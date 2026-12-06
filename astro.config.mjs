// @ts-check
import { defineConfig } from 'astro/config';

// Целевые браузеры: Windows XP (Chrome 49 / Firefox 52 / Supermium) и iOS 15.
// CSS собирается под них, а весь критический CSS встраивается прямо в HTML.
const legacyTargets = ['chrome49', 'firefox52', 'safari15', 'ios15'];

export default defineConfig({
  site: 'https://example.com',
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
