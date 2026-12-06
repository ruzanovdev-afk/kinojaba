import type { APIRoute } from 'astro';
import { cacheControl, getBoard } from '../../lib/board';

export const prerender = false;

/** Полное табло: идущие и ближайшие матчи. */
export const GET: APIRoute = async () => {
  const board = await getBoard();
  return new Response(JSON.stringify(board), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': cacheControl(board),
    },
  });
};
