import type { APIRoute } from 'astro';
import { cacheControl, getBoard, ticks } from '../../lib/board';

export const prerender = false;

/** Лёгкий JSON для опроса из браузера раз в 15 секунд: id, статус, счёт. */
export const GET: APIRoute = async () => {
  const board = await getBoard();
  const body = JSON.stringify({ live: board.live.map((m) => m.id), matches: ticks(board) });
  return new Response(body, {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': cacheControl(board, 30),
    },
  });
};
