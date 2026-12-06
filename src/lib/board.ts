import type { Board, LiveTick, Match } from './types';
import { fetchRunning, fetchUpcoming, getToken } from './pandascore';
import { mockMatches } from './mock';
import { byPopularity, bySoonest } from './rank';

const UPCOMING_WINDOW = 48 * 3600_000;
const UPCOMING_LIMIT = 12;

/** Табло: идущие матчи с официальной трансляцией + ближайшие на 48 часов. */
export async function getBoard(): Promise<Board> {
  const token = getToken();
  const [runningRaw, upcomingRaw] = token
    ? await Promise.all([fetchRunning(token), fetchUpcoming(token)])
    : splitMock();
  const running = runningRaw ?? [];
  const upcoming = upcomingRaw ?? [];

  const now = Date.now();
  const live = running
    .filter((m) => m.status === 'running' && m.streams.some((s) => s.official))
    .sort(byPopularity);

  const soon = upcoming
    .filter((m) => {
      if (m.status !== 'not_started' || !m.beginAt) return false;
      const t = Date.parse(m.beginAt);
      return t > now - 15 * 60_000 && t < now + UPCOMING_WINDOW;
    })
    .sort(bySoonest)
    .slice(0, UPCOMING_LIMIT);

  return {
    live,
    upcoming: soon,
    mock: !token,
    available: runningRaw !== null,
    updatedAt: new Date(now).toISOString(),
  };
}

function splitMock(): [Match[], Match[]] {
  const all = mockMatches();
  return [all.filter((m) => m.status === 'running'), all.filter((m) => m.status !== 'running')];
}

/** Cache-Control для страниц и JSON: без данных от API ответ не кешируем. */
export function cacheControl(board: Board, swr = 60): string {
  return board.available
    ? `public, max-age=0, s-maxage=15, stale-while-revalidate=${swr}`
    : 'no-store';
}

export function ticks(board: Board): LiveTick[] {
  return board.live.concat(board.upcoming).map((m) => ({ id: m.id, status: m.status, score: m.score }));
}
