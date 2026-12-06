import type { APIRoute } from 'astro';
import { allHubs, hubHref } from '../lib/hubs';
import { allMovies, moviesUpdatedAt } from '../lib/movies';

export const prerender = true;

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/**
 * Карта сайта собирается при сборке из тех же данных, что и страницы.
 * Матчи /live/<id> недолговечны и в карту не попадают.
 */
export const GET: APIRoute = ({ site }) => {
  const origin = site?.origin ?? '';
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

  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
