import type { Match } from './types';

export function matchTitle(m: Match): string {
  return `${m.teams[0].short} vs ${m.teams[1].short}`;
}

export function scoreText(m: Match): string {
  return `${m.score[0]} : ${m.score[1]}`;
}

export function seriesText(m: Match): string {
  return m.bestOf ? `Bo${m.bestOf}` : '';
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const pad = (n: number) => (n < 10 ? `0${n}` : String(n));

/**
 * Время начала в UTC — так оно приходит без JS. Скрипт live.js
 * переписывает его в часовой пояс пользователя.
 */
export function utcTime(iso: string): string {
  const d = new Date(iso);
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}, ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())} UTC`;
}
