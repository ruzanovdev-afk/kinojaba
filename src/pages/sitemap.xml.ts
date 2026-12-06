import type { APIRoute } from 'astro';
import { allHubs, hubHref } from '../lib/hubs';
import { allMovies, moviesUpdatedAt } from '../lib/movies';
import { PAGE_CACHE, siteOrigin } from '../lib/site';

export const prerender = false;

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/**
 * Карта сайта строится на запросе (домен зеркала берётся из запроса) из тех же данных, что и страницы.
 * Матчи /live/<id> недолговечны и в карту не попадают.
 */
export const GET: APIRoute = ({ url }) => {
  const origin = siteOrigin(url);
  const urls: { path: string; lastmod?: string }[] = [
    { path: '/', lastmod: moviesUpdatedAt ?? undefined },
    { path: '/movies', lastmod: moviesUpdatedAt ?? undefined },
    { path: '/live' },
    ...allHubs.map((h) => ({ path: hubHref(h), lastmod: moviesUpdatedAt ?? undefined })),
    ...allMovies.map((m) => ({ path: `/film/${m.slug}`, lastmod: m.updatedAt })),
  ];

  const xml =
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls
      .map((u) => `<url><loc>${esc(origin + u.path)}</loc>${u.lastmod ? `<lastmod>${u.lastmod.slice(0, 10)}</lastmod>` : ''}</url>`)
      .join('\n') +
    '\n</urlset>\n';

  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': PAGE_CACHE } });
};
