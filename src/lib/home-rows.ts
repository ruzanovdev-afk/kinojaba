import type { Row } from '../data/home';
import { rows as staticRows } from '../data/home';
import { img, srcset } from './img';
import { movies, topRated } from './movies';
import type { Movie } from './movie-types';

const poster = (m: Movie): Row['items'][number] => ({
  title: m.title,
  href: `/film/${m.slug}`,
  remote: m.posterPath ? { src: img(m.posterPath, 342), srcset: srcset(m.posterPath, [185, 342, 500]) } : undefined,
});

const backdrop = (m: Movie): Row['items'][number] => ({
  title: m.title,
  href: `/film/${m.slug}`,
  remote: m.backdropPath ? { src: img(m.backdropPath, 780), srcset: srcset(m.backdropPath, [500, 780, 1280]) } : undefined,
});

/**
 * Ряды главной. Если импорт TMDB уже был, «Most Popular» и «Movies for you» —
 * реальные фильмы; иначе остаются постеры из макета.
 */
export function homeRows(): Row[] {
  if (movies.length === 0) return staticRows;
  return staticRows
    .map((row) => {
    if (row.id === 'most-popular') return { ...row, items: movies.slice(0, 12).map(poster) };
    if (row.id === 'movies-for-you') return { ...row, items: topRated(8).map(backdrop) };
    return row;
    })
    .filter((row) => row.items.length > 0);
}
