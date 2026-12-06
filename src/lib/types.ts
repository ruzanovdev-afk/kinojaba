/** Основные игры получают бонус к популярности; остальные тоже показываем. */
export type GameSlug = 'cs2' | 'dota2' | 'valorant' | 'lol' | (string & {});
export type Tier = 's' | 'a' | 'b' | 'c' | 'd' | 'unranked';
export type MatchStatus = 'running' | 'not_started' | 'finished';

export interface Team {
  id: number;
  name: string;
  /** Короткое имя для карточки: NAVI, FaZe, T1. */
  short: string;
  logo: string | null;
}

export interface Stream {
  language: string;
  /** Ссылка на трансляцию на сайте площадки. */
  url: string;
  /** Канал Twitch, если трансляция на Twitch: по нему строим превью и плеер. */
  twitch: string | null;
  /** id видео YouTube, если трансляция на YouTube. */
  youtube: string | null;
  official: boolean;
  main: boolean;
}

export interface Match {
  id: number;
  status: MatchStatus;
  game: GameSlug;
  /** Короткое название игры для карточки: CS2, Dota 2. */
  gameName: string;
  tier: Tier;
  league: string;
  leagueLogo: string | null;
  tournament: string;
  /** ISO-время начала (фактического или по расписанию). */
  beginAt: string | null;
  bestOf: number | null;
  teams: [Team, Team];
  score: [number, number];
  streams: Stream[];
  popularity: number;
}

export interface Board {
  live: Match[];
  upcoming: Match[];
  /** true — данные из мока, токена PandaScore нет. */
  mock: boolean;
  /** false — PandaScore не ответил и данных в памяти нет: такой ответ нельзя кешировать. */
  available: boolean;
  updatedAt: string;
}

/** Лёгкая запись для опроса из браузера. */
export interface LiveTick {
  id: number;
  status: MatchStatus;
  score: [number, number];
}
