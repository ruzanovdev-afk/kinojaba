import type { Row } from '../data/home';
import { rows as staticRows } from '../data/home';
import { img, srcset } from './img';
import { hubLink } from './hubs';
import { movies, topGenres } from './movies';
import type { Movie } from './movie-types';

const GENRE_ROWS = 5;
const PER_ROW = 10;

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
 * Ряды главной. Если импорт TMDB уже был: «Most Popular» и ряды топ-5 жанров
 * (по числу фильмов в топ-100). Иначе — постеры из макета.
 */
export function homeRows(): Row[] {
  if (movies.length === 0) return staticRows;

  const popular = staticRows.find((r) => r.id === 'most-popular') as Row;
  const rows: Row[] = [{ ...popular, items: movies.slice(0, 12).map(poster) }];

  // Жанры сильно пересекаются (боевик + фантастика + приключения), поэтому
  // в каждом ряду сначала фильмы, которых ещё не было выше, затем уже показанные.
  const shown = new Set<number>();
  topGenres(GENRE_ROWS).forEach((genre, i) => {
    const inGenre = movies.filter((m) => m.genres.includes(genre) && m.backdropPath);
    const picked = inGenre
      .filter((m) => !shown.has(m.id))
      .concat(inGenre.filter((m) => shown.has(m.id)))
      .slice(0, PER_ROW)
      .sort((a, b) => a.rank - b.rank);
    picked.forEach((m) => shown.add(m.id));
    rows.push({
      id: `genre-${i + 1}`,
      title: genre,
      seeAllHref: hubLink('genre', genre) ?? '/movies',
      variant: 'landscape',
      items: picked.map(backdrop),
    });
  });

  return rows.filter((row) => row.items.length > 0);
}
