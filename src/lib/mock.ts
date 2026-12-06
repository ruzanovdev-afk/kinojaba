/**
 * Моковые матчи для запуска без PANDASCORE_TOKEN.
 * Счёт меняется раз в минуту, чтобы было видно автообновление.
 */
import type { GameSlug, Match, Stream, Tier } from './types';
import { popularity } from './rank';

interface Seed {
  id: number;
  game: GameSlug;
  tier: Tier;
  league: string;
  tournament: string;
  bestOf: number;
  teams: [string, string, string, string];
  /** Сдвиг начала относительно «сейчас», минуты. Отрицательный — уже идёт. */
  start: number;
  streams: [string, string][];
}

const SEEDS: Seed[] = [
  { id: 900001, game: 'cs2', tier: 's', league: 'IEM', tournament: 'IEM Cologne · Playoffs', bestOf: 3, teams: ['Natus Vincere', 'NAVI', 'FaZe Clan', 'FaZe'], start: -70, streams: [['eslcs', 'en'], ['eslcs_ru', 'ru']] },
  { id: 900002, game: 'dota2', tier: 's', league: 'PGL', tournament: 'PGL Wallachia · Group stage', bestOf: 3, teams: ['Team Spirit', 'Spirit', 'Gaimin Gladiators', 'GG'], start: -40, streams: [['pgl_dota2', 'en'], ['pgl_dota2ru', 'ru']] },
  { id: 900003, game: 'valorant', tier: 'a', league: 'VCT', tournament: 'VCT EMEA · Week 4', bestOf: 3, teams: ['Fnatic', 'FNC', 'Team Heretics', 'TH'], start: -25, streams: [['valorant_emea', 'en']] },
  { id: 900004, game: 'lol', tier: 'a', league: 'LEC', tournament: 'LEC Summer · Week 6', bestOf: 1, teams: ['G2 Esports', 'G2', 'Fnatic', 'FNC'], start: -15, streams: [['lec', 'en']] },
  { id: 900005, game: 'cs2', tier: 'b', league: 'CCT', tournament: 'CCT Europe · Series 9', bestOf: 3, teams: ['Into the Breach', 'ITB', 'Sashi Esport', 'Sashi'], start: -55, streams: [['cct_cs', 'en']] },
  { id: 900006, game: 'cs2', tier: 's', league: 'BLAST', tournament: 'BLAST Premier · World Final', bestOf: 3, teams: ['Team Vitality', 'Vitality', 'MOUZ', 'MOUZ'], start: 90, streams: [['blastpremier', 'en'], ['blast_ru', 'ru']] },
  { id: 900007, game: 'dota2', tier: 'a', league: 'DreamLeague', tournament: 'DreamLeague S24', bestOf: 3, teams: ['Team Liquid', 'Liquid', 'Tundra Esports', 'Tundra'], start: 180, streams: [['dreamleague', 'en']] },
  { id: 900008, game: 'lol', tier: 's', league: 'LCK', tournament: 'LCK Summer · Week 7', bestOf: 3, teams: ['T1', 'T1', 'Gen.G', 'GEN'], start: 360, streams: [['lck', 'en']] },
];

const GAME_NAMES: Record<string, string> = { cs2: 'CS2', dota2: 'Dota 2', valorant: 'Valorant', lol: 'LoL' };

function stream([channel, language]: [string, string], i: number): Stream {
  return { language, url: `https://www.twitch.tv/${channel}`, twitch: channel, youtube: null, official: true, main: i === 0 };
}

export function mockMatches(now = Date.now()): Match[] {
  return SEEDS.map((s) => {
    const begin = now + s.start * 60_000;
    const running = s.start < 0;
    // Детерминированно растущий счёт: одна «карта» в ~минуту реального времени, не выше лимита серии.
    const played = running ? Math.floor((now / 60_000 + s.id) % (s.bestOf + 1)) : 0;
    const need = Math.ceil(s.bestOf / 2);
    const a = Math.min(need, Math.ceil(played / 2));
    const b = Math.min(need - (a === need ? 1 : 0), Math.floor(played / 2));
    const base = {
      id: s.id,
      status: running ? ('running' as const) : ('not_started' as const),
      game: s.game,
      gameName: GAME_NAMES[s.game] ?? s.game,
      tier: s.tier,
      league: s.league,
      leagueLogo: null,
      tournament: s.tournament,
      beginAt: new Date(begin).toISOString(),
      bestOf: s.bestOf,
      teams: [
        { id: s.id * 10 + 1, name: s.teams[0], short: s.teams[1], logo: null },
        { id: s.id * 10 + 2, name: s.teams[2], short: s.teams[3], logo: null },
      ] as Match['teams'],
      score: [a, b] as [number, number],
      streams: s.streams.map(stream),
    };
    return { ...base, popularity: popularity(base) };
  });
}
