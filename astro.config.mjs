// @ts-check
import { defineConfig, envField } from 'astro/config';

// Целевые браузеры: Windows XP (Chrome 49 / Firefox 52 / Supermium) и iOS 15.
// CSS собирается под них, а весь критический CSS встраивается прямо в HTML.
const legacyTargets = ['chrome49', 'firefox52', 'safari15', 'ios15'];

// Адаптер выбирается при сборке: на Vercel — vercel, в остальных случаях — node
// (Docker, свой сервер). Можно задать явно: DEPLOY_TARGET=vercel | node.
const target = process.env.DEPLOY_TARGET || (process.env.VERCEL ? 'vercel' : 'node');
const adapter =
  target === 'vercel'
    ? (await import('@astrojs/vercel')).default()
    : (await import('@astrojs/node')).default({ mode: 'standalone' });

export default defineConfig({
  adapter,
  // Токен читается только на сервере во время работы и не вшивается в сборку.
  env: {
    schema: {
      PANDASCORE_TOKEN: envField.string({ context: 'server', access: 'secret', optional: true }),
      // Необязательно: закрепляет один основной домен для canonical. Без него — домен из запроса.
      SITE_URL: envField.string({ context: 'server', access: 'secret', optional: true }),
    },
  },
  // Сайт живёт на множестве зеркал с неизвестными заранее доменами. Без этого списка Astro
  // игнорирует Host и считает адрес запроса localhost. Домен нужен только для canonical/sitemap.
  security: {
    allowedDomains: [{}], // пустой шаблон = любой домен
  },
  scopedStyleStrategy: 'class',
  build: {
    inlineStylesheets: 'always',
  },
  compressHTML: true,
  vite: {
    build: {
      cssTarget: legacyTargets,
      target: legacyTargets,
    },
  },
});
