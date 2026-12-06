import type { Match, Tier } from './types';

const TIER_SCORE: Record<Tier, number> = { s: 100, a: 60, b: 30, c: 15, d: 5, unranked: 0 };
const MAIN_GAMES = ['cs2', 'dota2', 'valorant', 'lol'];

/**
 * Популярность: уровень турнира + идёт сейчас + есть стрим + русская трансляция
 * + основная игра (CS2, Dota 2, Valorant, LoL).
 */
export function popularity(m: Omit<Match, 'popularity'>): number {
  let score = TIER_SCORE[m.tier];
  if (m.status === 'running') score += 50;
  if (m.streams.length > 0) score += 15;
  if (m.streams.some((s) => s.language === 'ru')) score += 10;
  if (MAIN_GAMES.indexOf(m.game) !== -1) score += 20;
  return score;
}

const time = (m: Match) => (m.beginAt ? Date.parse(m.beginAt) : Number.MAX_SAFE_INTEGER);

export function byPopularity(a: Match, b: Match): number {
  return b.popularity - a.popularity || time(a) - time(b) || a.id - b.id;
}

export function bySoonest(a: Match, b: Match): number {
  return time(a) - time(b) || b.popularity - a.popularity;
}
