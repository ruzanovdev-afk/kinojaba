import type { APIRoute } from 'astro';
import { PAGE_CACHE, siteOrigin } from '../lib/site';

export const prerender = false;

export const GET: APIRoute = ({ url }) => {
  const origin = siteOrigin(url);
  const body = ['User-agent: *', 'Allow: /', 'Disallow: /api/', '', `Sitemap: ${origin}/sitemap.xml`, ''].join('\n');
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': PAGE_CACHE } });
};
