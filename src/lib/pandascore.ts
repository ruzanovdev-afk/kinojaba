import { PANDASCORE_TOKEN } from 'astro:env/server';
import type { GameSlug, Match, MatchStatus, Stream, Team, Tier } from './types';
import { popularity } from './rank';
import { twitchChannel, youtubeId } from './streams';

const API = 'https://api.pandascore.co';

/** Сколько живёт ответ в памяти процесса. CDN кеширует страницу поверх этого. */
const TTL_RUNNING = 15_000;
const TTL_UPCOMING = 5 * 60_000;
const TIMEOUT = 8_000;

/** Основные игры: свой slug и короткое имя. Остальные показываем под их именем из API. */
const GAMES: Record<string, [GameSlug, string]> = {
  'cs-go': ['cs2', 'CS2'],
  'cs-2': ['cs2', 'CS2'],
  cs2: ['cs2', 'CS2'],
  'dota-2': ['dota2', 'Dota 2'],
  valorant: ['valorant', 'Valorant'],
  'league-of-legends': ['lol', 'LoL'],
  lol: ['lol', 'LoL'],
};

const SHORT_NAMES: Record<string, string> = {
  'cod-mw': 'CoD',
  ow: 'Overwatch',
  'r6-siege': 'R6',
  pubg: 'PUBG',
  'rl': 'Rocket League',
  kog: 'Honor of Kings',
  'mobile-legends': 'MLBB',
  'starcraft-2': 'SC2',
  'ea-sports-fc': 'EA FC',
};

const TIERS: Tier[] = ['s', 'a', 'b', 'c', 'd'];

/** Токен из окружения во время работы (astro:env secret — в сборку не попадает). */
export function getToken(): string | undefined {
  return PANDASCORE_TOKEN || undefined;
}

/* ---------- сырые типы ответа PandaScore (только нужные поля) ---------- */

interface RawTeam {
  id: number;
  name: string;
  acronym: string | null;
  image_url: string | null;
}

interface RawMatch {
  id: number;
  status: string;
  begin_at: string | null;
  scheduled_at: string | null;
  number_of_games: number | null;
  match_type: string | null;
  opponents: { type: string; opponent: RawTeam }[];
  results: { team_id: number; score: number }[];
  league: { name: string; image_url: string | null } | null;
  serie: { full_name: string | null; tier?: string | null } | null;
  tournament: { name: string; tier?: string | null } | null;
  videogame: { slug: string; name: string } | null;
  streams_list: {
    main: boolean;
    language: string;
    official: boolean;
    raw_url: string | null;
    embed_url: string | null;
  }[];
}

/* ---------- нормализация ---------- */

function team(raw: RawTeam): Team {
  return {
    id: raw.id,
    name: raw.name,
    short: raw.acronym && raw.acronym.length <= 6 ? raw.acronym : raw.name,
    logo: raw.image_url,
  };
}

export function normalize(raw: RawMatch): Match | null {
  if (!raw.videogame) return null;
  const known = GAMES[raw.videogame.slug];
  const game: GameSlug = known ? known[0] : raw.videogame.slug;
  const gameName = known ? known[1] : SHORT_NAMES[raw.videogame.slug] ?? raw.videogame.name;

  const tierRaw = (raw.tournament?.tier || raw.serie?.tier || '').toLowerCase();
  const tier: Tier = TIERS.find((t) => t === tierRaw) ?? 'unranked';

  const opponents = raw.opponents.filter((o) => o.type === 'Team').map((o) => o.opponent);
  if (opponents.length !== 2) return null;
  const teams: [Team, Team] = [team(opponents[0]), team(opponents[1])];

  const scoreOf = (id: number) => raw.results.find((r) => r.team_id === id)?.score ?? 0;

  const streams: Stream[] = raw.streams_list
    .filter((s) => s.raw_url || s.embed_url)
    .map((s) => ({
      language: (s.language || 'en').toLowerCase(),
      url: (s.raw_url || s.embed_url) as string,
      twitch: twitchChannel(s.raw_url) || twitchChannel(s.embed_url),
      youtube: youtubeId(s.raw_url) || youtubeId(s.embed_url),
      official: s.official,
      main: s.main,
    }));

  const status: MatchStatus =
    raw.status === 'running' ? 'running' : raw.status === 'finished' ? 'finished' : 'not_started';

  const base = {
    id: raw.id,
    status,
    game,
    gameName,
    tier,
    league: raw.league?.name ?? raw.tournament?.name ?? '',
    leagueLogo: raw.league?.image_url ?? null,
    tournament: [raw.serie?.full_name, raw.tournament?.name].filter(Boolean).join(' · '),
    beginAt: raw.begin_at ?? raw.scheduled_at,
    bestOf: raw.match_type === 'best_of' ? raw.number_of_games : null,
    teams,
    score: [scoreOf(teams[0].id), scoreOf(teams[1].id)] as [number, number],
    streams,
  };
  return { ...base, popularity: popularity(base) };
}

/* ---------- кеш в памяти процесса ---------- */

/** null — данных нет совсем: API не ответил, а в памяти ещё пусто. */
type Result = Match[] | null;

interface Entry {
  at: number;
  data: Result;
  pending?: Promise<Result>;
}

const cache = new Map<string, Entry>();

async function request(path: string, token: string): Promise<RawMatch[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT);
  try {
    const res = await fetch(`${API}${path}`, {
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`PandaScore ${res.status} ${path}`);
    return (await res.json()) as RawMatch[];
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Запрос с кешем: свежие данные отдаём из памяти, одновременные запросы
 * склеиваем в один, при ошибке API отдаём последние удачные данные.
 */
async function cached(path: string, ttl: number, token: string): Promise<Result> {
  const now = Date.now();
  const entry = cache.get(path);
  if (entry && entry.data && now - entry.at < ttl) return entry.data;
  if (entry?.pending) return entry.pending;

  const pending = request(path, token)
    .then((raw) => {
      const data = raw.map(normalize).filter((m): m is Match => m !== null);
      cache.set(path, { at: Date.now(), data });
      return data;
    })
    .catch((err) => {
      console.error('[pandascore]', err instanceof Error ? err.message : err);
      const stale = cache.get(path);
      if (stale?.data) {
        stale.pending = undefined;
        return stale.data;
      }
      cache.delete(path);
      return null;
    });

  cache.set(path, { at: entry?.at ?? 0, data: entry?.data ?? null, pending });
  return pending;
}

export function fetchRunning(token: string): Promise<Result> {
  return cached('/matches/running?per_page=100', TTL_RUNNING, token);
}

export function fetchUpcoming(token: string): Promise<Result> {
  return cached('/matches/upcoming?sort=begin_at&per_page=100', TTL_UPCOMING, token);
}
