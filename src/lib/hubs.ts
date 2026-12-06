/**
 * Хабы — страницы-подборки (жанр, год, режиссёр, актёр). Строятся из тех же
 * данных TMDB, что и страницы фильмов, и дают сайту длинный хвост запросов
 * вроде «фантастика 2026» или «фильмы Кристофера Нолана».
 *
 * Хаб создаётся только если в нём достаточно фильмов: пустые и тонкие
 * страницы поисковики считают мусором и тянут вниз весь сайт.
 */
import type { Movie } from './movie-types';
import { allMovies, isInTop } from './movies';

export type HubKind = 'genre' | 'year' | 'director' | 'actor';

export interface Hub {
  kind: HubKind;
  /** Часть адреса: /genre/<slug>. */
  slug: string;
  /** Жанр, год или имя человека. */
  name: string;
  /** Фильмы подборки: сначала из текущего топа по рангу, затем остальные по популярности. */
  movies: Movie[];
}

/** Минимум фильмов, при котором хаб получает страницу. */
export const MIN_MOVIES: Record<HubKind, number> = {
  genre: 3,
  year: 3,
  director: 2,
  actor: 2,
};

const PREFIX: Record<HubKind, string> = {
  genre: '/genre',
  year: '/year',
  director: '/director',
  actor: '/actor',
};

const TRANSLIT: Record<string, string> = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l',
  м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'ts', ч: 'ch',
  ш: 'sh', щ: 'sch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya',
};

/** «Роберт Дауни мл.» → «robert-douni-ml». */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[а-яё]/g, (c) => TRANSLIT[c] ?? '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

const byPopularity = (a: Movie, b: Movie) => {
  const ta = isInTop(a) ? 0 : 1;
  const tb = isInTop(b) ? 0 : 1;
  return ta - tb || (ta === 0 ? a.rank - b.rank : b.popularity - a.popularity);
};

function group(kind: HubKind, keysOf: (m: Movie) => (string | null)[], nameOf: (key: string) => string): Hub[] {
  const buckets = new Map<string, Movie[]>();
  for (const m of allMovies) {
    for (const key of new Set(keysOf(m))) {
      if (!key) continue;
      const list = buckets.get(key) ?? [];
      list.push(m);
      buckets.set(key, list);
    }
  }

  // Разные имена могут дать один слаг («Крис» и «Kris»); второму добавляем счётчик.
  const used = new Set<string>();
  const hubs: Hub[] = [];
  for (const [key, list] of buckets) {
    if (list.length < MIN_MOVIES[kind]) continue;
    const base = slugify(nameOf(key)) || 'x';
    let slug = base;
    for (let n = 2; used.has(slug); n++) slug = `${base}-${n}`;
    used.add(slug);
    hubs.push({ kind, slug, name: nameOf(key), movies: list.slice().sort(byPopularity) });
  }
  return hubs.sort((a, b) => b.movies.length - a.movies.length || a.name.localeCompare(b.name, 'ru'));
}

const hubs: Record<HubKind, Hub[]> = {
  genre: group('genre', (m) => m.genres, (k) => k),
  year: group('year', (m) => [m.year ? String(m.year) : null], (k) => k),
  director: group('director', (m) => [m.director], (k) => k),
  actor: group('actor', (m) => m.cast, (k) => k),
};

// Годы показываем от новых к старым, а не по числу фильмов.
hubs.year.sort((a, b) => Number(b.name) - Number(a.name));

export const genreHubs = hubs.genre;
export const yearHubs = hubs.year;
export const directorHubs = hubs.director;
export const actorHubs = hubs.actor;
export const allHubs: Hub[] = [...hubs.genre, ...hubs.year, ...hubs.director, ...hubs.actor];

const index = new Map<string, Hub>();
for (const h of allHubs) index.set(`${h.kind}:${h.name}`, h);

/** Хаб по жанру/году/имени; undefined, если подборка слишком мала и страницы нет. */
export function findHub(kind: HubKind, name: string | number): Hub | undefined {
  return index.get(`${kind}:${name}`);
}

export function hubHref(hub: Hub): string {
  return `${PREFIX[hub.kind]}/${hub.slug}`;
}

/** Ссылка на хаб или null, если хаба нет. */
export function hubLink(kind: HubKind, name: string | number): string | null {
  const hub = findHub(kind, name);
  return hub ? hubHref(hub) : null;
}

/** Хаб по слагу из адреса. */
export function hubBySlug(kind: HubKind, slug: string | undefined): Hub | undefined {
  return hubs[kind].find((h) => h.slug === slug);
}
