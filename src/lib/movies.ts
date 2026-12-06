/**
 * Данные фильмов из data/movies.json (топ-100) и data/archive.json
 * (все фильмы, бывшие в топе). Файлы пишет `npm run import`.
 * Если импорта ещё не было, списки пустые — главная показывает постеры из макета.
 */
import type { Movie, MoviesFile } from './movie-types';

const files = import.meta.glob<MoviesFile>(['../../data/movies.json', '../../data/archive.json'], {
  eager: true,
  import: 'default',
});

const current = files['../../data/movies.json'];
const archive = files['../../data/archive.json'];

export const moviesUpdatedAt: string | null = current?.updatedAt ?? null;

/** Текущий топ в порядке популярности. */
export const movies: Movie[] = current?.movies ?? [];

/** Все фильмы со страницей: текущий топ + выпавшие из него. */
export const allMovies: Movie[] = (() => {
  const byId = new Map<number, Movie>();
  for (const m of archive?.movies ?? []) byId.set(m.id, m);
  for (const m of movies) byId.set(m.id, m);
  return [...byId.values()];
})();

export function isInTop(m: Movie): boolean {
  return movies.some((x) => x.id === m.id);
}

/** Фильмы из топа с наибольшим числом общих жанров. */
export function similar(m: Movie, limit = 6): Movie[] {
  return movies
    .filter((x) => x.id !== m.id)
    .map((x) => ({ x, common: x.genres.filter((g) => m.genres.includes(g)).length }))
    .filter((s) => s.common > 0)
    .sort((a, b) => b.common - a.common || a.x.rank - b.x.rank)
    .slice(0, limit)
    .map((s) => s.x);
}

/** Самые частые жанры в топе — по числу фильмов, при равенстве по популярности. */
export function topGenres(limit = 5): string[] {
  const stats = new Map<string, { count: number; best: number }>();
  for (const m of movies) {
    for (const g of m.genres) {
      const s = stats.get(g) ?? { count: 0, best: m.rank };
      s.count++;
      s.best = Math.min(s.best, m.rank);
      stats.set(g, s);
    }
  }
  return [...stats.entries()]
    .sort((a, b) => b[1].count - a[1].count || a[1].best - b[1].best)
    .slice(0, limit)
    .map(([g]) => g);
}

/* ---------- форматирование ---------- */

export function runtimeText(min: number | null): string {
  if (!min) return '';
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h ? `${h} ч ${m} мин` : `${m} мин`;
}

const MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];

export function dateText(iso: string): string {
  const d = new Date(iso);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

export function plural(n: number, one: string, few: string, many: string): string {
  const n10 = n % 10;
  const n100 = n % 100;
  if (n10 === 1 && n100 !== 11) return one;
  if (n10 >= 2 && n10 <= 4 && (n100 < 12 || n100 > 14)) return few;
  return many;
}
