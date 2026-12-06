/**
 * Импорт топ-100 популярных фильмов из TMDB в data/movies.json.
 *
 *   npm run import            (нужен TMDB_TOKEN в окружении или .env)
 *
 * Запускается до сборки сайта и не зависит от хостинга. Пишет:
 *   data/movies.json  — текущий топ-100 в порядке популярности;
 *   data/archive.json — все фильмы, когда-либо бывшие в топе (страницы не пропадают).
 *
 * Если данных подозрительно мало, файлы не перезаписываются и скрипт падает —
 * сайт продолжает работать на предыдущей версии.
 */
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Movie, MoviesFile, Provider, ProviderType } from '../src/lib/movie-types.ts';

const API = 'https://api.themoviedb.org/3';
const LANG = 'ru-RU';
const REGION = 'RU';
const PAGES = 5;
const MIN_MOVIES = 90;
const MAX_INCOMPLETE = 10;
const RPS = 10;
const TIMEOUT = 10_000;
const RETRIES = 3;

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DATA_DIR = join(ROOT, 'data');

const token = process.env.TMDB_TOKEN;
if (!token) {
  console.error('TMDB_TOKEN не задан. Добавьте его в .env или окружение.');
  process.exit(1);
}

/* ---------- запросы с лимитом, таймаутом и повторами ---------- */

class NotFound extends Error {}

let nextSlot = 0;
async function throttle(): Promise<void> {
  const now = Date.now();
  const wait = Math.max(0, nextSlot - now);
  nextSlot = Math.max(now, nextSlot) + 1000 / RPS;
  if (wait) await sleep(wait);
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

async function tmdb<T>(path: string, params: Record<string, string> = {}): Promise<T> {
  const url = new URL(API + path);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);

  for (let attempt = 0; ; attempt++) {
    await throttle();
    let status = 0;
    try {
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
        signal: AbortSignal.timeout(TIMEOUT),
      });
      status = res.status;
      if (res.ok) return (await res.json()) as T;
      if (status === 404) throw new NotFound(path);
      if (status === 401) throw new Error('TMDB 401: неверный TMDB_TOKEN');
    } catch (err) {
      if (err instanceof NotFound || (err instanceof Error && err.message.startsWith('TMDB 401'))) throw err;
      // сетевые ошибки и таймаут — повторяем ниже
    }
    if (attempt >= RETRIES) throw new Error(`TMDB ${status || 'timeout'} ${path}`);
    await sleep(status === 429 ? 2000 : 1000 * 2 ** attempt);
  }
}

/* ---------- сырые типы TMDB (только нужные поля) ---------- */

interface RawListItem {
  id: number;
  adult: boolean;
}

interface RawProvider {
  provider_id: number;
  provider_name: string;
  logo_path: string;
}

interface RawDetails {
  id: number;
  title: string;
  original_title: string;
  overview: string;
  release_date: string;
  runtime: number | null;
  genres: { id: number; name: string }[];
  vote_average: number;
  vote_count: number;
  popularity: number;
  poster_path: string | null;
  backdrop_path: string | null;
  adult: boolean;
  credits?: {
    cast: { name: string; order: number }[];
    crew: { name: string; job: string }[];
  };
  videos?: { results: { site: string; type: string; key: string; iso_639_1: string; official: boolean }[] };
  release_dates?: { results: { iso_3166_1: string; release_dates: { certification: string; type: number }[] }[] };
  'watch/providers'?: {
    results: Record<string, Partial<Record<'flatrate' | 'rent' | 'buy' | 'free' | 'ads', RawProvider[]>>>;
  };
  external_ids?: { imdb_id: string | null };
}

/* ---------- нормализация ---------- */

const TRANSLIT: Record<string, string> = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i', й: 'y',
  к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f',
  х: 'h', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya',
  // латиница, которую не разбирает NFKD
  ı: 'i', ß: 'ss', ø: 'o', æ: 'ae', œ: 'oe', ł: 'l', đ: 'd', ð: 'd', þ: 'th',
};

export function slugify(title: string, year: number | null): string {
  const base = title
    .toLowerCase()
    .split('')
    .map((c) => TRANSLIT[c] ?? c)
    .join('')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/, '');
  return [base || 'film', year].filter(Boolean).join('-');
}

function trailerKey(d: RawDetails, enVideos: RawDetails['videos']): string | null {
  const pick = (list: NonNullable<RawDetails['videos']>['results'] = []) =>
    list
      .filter((v) => v.site === 'YouTube' && v.type === 'Trailer')
      .sort((a, b) => Number(b.official) - Number(a.official))[0]?.key ?? null;
  return pick(d.videos?.results) ?? pick(enVideos?.results);
}

function ageRating(d: RawDetails): string | null {
  const ru = d.release_dates?.results.find((r) => r.iso_3166_1 === REGION);
  const cert = ru?.release_dates.map((r) => r.certification).find((c) => c);
  return cert || null;
}

function providers(d: RawDetails): Provider[] {
  const ru = d['watch/providers']?.results?.[REGION];
  if (!ru) return [];
  const map: [keyof typeof ru, ProviderType][] = [
    ['free', 'free'],
    ['ads', 'free'],
    ['flatrate', 'subscription'],
    ['rent', 'rent'],
    ['buy', 'buy'],
  ];
  const out: Provider[] = [];
  for (const [key, type] of map) {
    for (const p of ru[key] ?? []) {
      if (out.some((o) => o.id === p.provider_id && o.type === type)) continue;
      out.push({ id: p.provider_id, name: p.provider_name, logoPath: p.logo_path, type });
    }
  }
  return out;
}

function normalize(d: RawDetails, rank: number, en: Pick<RawDetails, 'overview' | 'videos'> | null, now: string): Movie {
  const year = d.release_date ? Number(d.release_date.slice(0, 4)) || null : null;
  const ruOverview = d.overview?.trim();
  return {
    id: d.id,
    slug: '',
    title: d.title || d.original_title,
    originalTitle: d.original_title,
    overview: ruOverview || en?.overview?.trim() || '',
    overviewLang: ruOverview ? 'ru' : 'en',
    year,
    runtime: d.runtime || null,
    genres: d.genres.map((g) => g.name.charAt(0).toUpperCase() + g.name.slice(1)),
    ageRating: ageRating(d),
    voteAverage: Math.round(d.vote_average * 10) / 10,
    voteCount: d.vote_count,
    popularity: d.popularity,
    rank,
    posterPath: d.poster_path,
    backdropPath: d.backdrop_path,
    director: d.credits?.crew.find((c) => c.job === 'Director')?.name ?? null,
    cast: (d.credits?.cast ?? []).sort((a, b) => a.order - b.order).slice(0, 6).map((c) => c.name),
    trailerYoutubeKey: trailerKey(d, en?.videos),
    imdbId: d.external_ids?.imdb_id || null,
    providers: providers(d),
    updatedAt: now,
  };
}

/* ---------- запись ---------- */

async function readJson<T>(file: string): Promise<T | null> {
  try {
    return JSON.parse(await readFile(file, 'utf8')) as T;
  } catch {
    return null;
  }
}

async function writeAtomic(file: string, data: unknown): Promise<void> {
  const tmp = `${file}.tmp`;
  await writeFile(tmp, JSON.stringify(data, null, 2) + '\n');
  await rename(tmp, file);
}

/* ---------- основной сценарий ---------- */

async function main() {
  const started = Date.now();
  const now = new Date().toISOString();

  await tmdb('/genre/movie/list', { language: LANG }); // проверка токена и справочник жанров

  const ids: number[] = [];
  for (let page = 1; page <= PAGES; page++) {
    const res = await tmdb<{ results: RawListItem[] }>('/movie/popular', {
      language: LANG,
      region: REGION,
      page: String(page),
    });
    for (const m of res.results) if (!m.adult && !ids.includes(m.id)) ids.push(m.id);
  }

  // Слаги из архива не меняются: ссылки на фильмы остаются постоянными.
  const archive = (await readJson<MoviesFile>(join(DATA_DIR, 'archive.json')))?.movies ?? [];
  const knownSlug = new Map(archive.map((m) => [m.id, m.slug]));
  const used = new Set(archive.map((m) => m.slug));

  const movies: Movie[] = [];
  let skipped = 0;
  let english = 0;

  await Promise.all(
    ids.slice(0, 100).map(async (id, i) => {
      try {
        const d = await tmdb<RawDetails>(`/movie/${id}`, {
          language: LANG,
          append_to_response: 'credits,videos,release_dates,watch/providers,external_ids',
          include_video_language: 'ru,en,null',
        });
        if (d.adult) return;
        const needEn = !d.overview?.trim();
        const en = needEn ? await tmdb<RawDetails>(`/movie/${id}`, { language: 'en-US', append_to_response: 'videos' }) : null;
        if (needEn) english++;
        movies.push(normalize(d, i + 1, en, now));
      } catch (err) {
        skipped++;
        console.warn(`пропущен ${id}: ${err instanceof Error ? err.message : err}`);
      }
    }),
  );

  movies.sort((a, b) => a.rank - b.rank);
  movies.forEach((m, i) => {
    m.rank = i + 1;
    const existing = knownSlug.get(m.id);
    if (existing) {
      m.slug = existing;
      return;
    }
    let slug = slugify(m.title, m.year);
    if (used.has(slug)) slug = `${slug}-${m.id}`;
    used.add(slug);
    m.slug = slug;
  });

  const incomplete = movies.filter((m) => !m.title || !m.posterPath).length;
  const withProviders = movies.filter((m) => m.providers.length > 0).length;
  const withTrailer = movies.filter((m) => m.trailerYoutubeKey).length;

  console.log(
    `фильмов: ${movies.length}, пропущено: ${skipped}, без русского описания: ${english}, ` +
      `с «где смотреть»: ${withProviders}, с трейлером: ${withTrailer}, ` +
      `за ${((Date.now() - started) / 1000).toFixed(1)} с`,
  );

  if (movies.length < MIN_MOVIES || incomplete > MAX_INCOMPLETE) {
    console.error(`Проверка не пройдена: фильмов ${movies.length} (< ${MIN_MOVIES}) или без названия/постера ${incomplete}. Файлы не изменены.`);
    process.exit(1);
  }

  const archiveById = new Map(archive.map((m) => [m.id, m]));
  for (const m of movies) archiveById.set(m.id, m);

  await mkdir(DATA_DIR, { recursive: true });
  await writeAtomic(join(DATA_DIR, 'movies.json'), { updatedAt: now, movies } satisfies MoviesFile);
  await writeAtomic(join(DATA_DIR, 'archive.json'), {
    updatedAt: now,
    movies: [...archiveById.values()].sort((a, b) => a.id - b.id),
  } satisfies MoviesFile);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
