import { SITE_URL } from 'astro:env/server';

/**
 * Адрес сайта для canonical, og:url, sitemap и robots. Сайт стоит на многих
 * зеркалах с одной сборкой, поэтому по умолчанию берём домен из запроса.
 * Задан SITE_URL — все зеркала указывают canonical на него.
 */
export function siteOrigin(url: URL): string {
  return SITE_URL ? new URL(SITE_URL).origin : url.origin;
}

/** Страницы собираются из JSON в сборке и меняются только с деплоем: CDN держит их долго. */
export const PAGE_CACHE = 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400';
