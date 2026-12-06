/** Фильм в формате сайта. Фронт работает с этим типом, а не с форматом TMDB. */
export interface Movie {
  id: number;
  slug: string;
  title: string;
  originalTitle: string;
  overview: string;
  overviewLang: 'ru' | 'en';
  year: number | null;
  /** Длительность, минуты. */
  runtime: number | null;
  genres: string[];
  ageRating: string | null;
  voteAverage: number;
  voteCount: number;
  popularity: number;
  /** Позиция в /movie/popular, 1–100. В архиве — последняя известная. */
  rank: number;
  posterPath: string | null;
  backdropPath: string | null;
  director: string | null;
  cast: string[];
  trailerYoutubeKey: string | null;
  imdbId: string | null;
  providers: Provider[];
  updatedAt: string;
}

export type ProviderType = 'subscription' | 'rent' | 'buy' | 'free';

export interface Provider {
  id: number;
  name: string;
  logoPath: string;
  type: ProviderType;
}

export interface MoviesFile {
  updatedAt: string;
  movies: Movie[];
}
