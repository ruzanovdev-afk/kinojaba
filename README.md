# BD Screens

Сайт на Astro. Главная и страница трансляции рендерятся на сервере: в ленте
«Live Show» и на `/live/<id>` — реальные киберспортивные матчи из
[PandaScore](https://pandascore.co) с трансляциями Twitch и YouTube.

Поддержка браузеров: Chrome 49 / Firefox 52 (Windows XP) и iOS 15. Без JS всё
работает, просто без автообновления счёта и встроенного плеера (ссылка ведёт на
трансляцию).

## Запуск

```bash
cp .env.example .env   # вписать PANDASCORE_TOKEN
npm ci
npm run dev
```

Без `PANDASCORE_TOKEN` сайт показывает моковые матчи, счёт в них меняется раз в минуту.

Проверка production-сборки локально:

```bash
npm run build
node --env-file=.env dist/server/entry.mjs   # http://localhost:4321
```

## Как устроено

| Путь | Что отдаёт |
|---|---|
| `/` | главная, лента «Live Show»: идущие матчи по популярности, если их мало — ближайшие |
| `/live` | редирект на самый популярный идущий матч |
| `/live/<id>` | страница трансляции: плеер, счёт, выбор языка (`?stream=N`), другие эфиры, ближайшие матчи |
| `/api/live.json` | id, статус и счёт — его раз в 15 с опрашивает браузер |
| `/api/matches.json` | полное табло |

- `src/lib/pandascore.ts` — запросы к API, нормализация, кеш в памяти (15 с для идущих,
  5 мин для ближайших), при ошибке API — последние удачные данные.
- `src/lib/rank.ts` — популярность: уровень турнира (S 100 / A 60 / B 30 / C 15 / D 5)
  + идёт сейчас (+50) + есть стрим (+15) + русская трансляция (+10)
  + CS2, Dota 2, Valorant или LoL (+20).
- `src/scripts/live.js` — ES5-скрипт, встраивается в HTML: опрос счёта, локальное время,
  плеер по клику. В фоновой вкладке опрос на паузе.

Кеш — только стандартный `Cache-Control: s-maxage=15, stale-while-revalidate`,
поэтому одинаково работает на CDN Vercel, Cloudflare и за nginx. Если PandaScore
не ответил и данных в памяти нет, ответ уходит с `no-store`, чтобы CDN не закешировал пустую ленту.
Бюджет API: не больше ≈250 запросов в час при лимите 1000.

## Деплой

**Vercel:** импортировать репозиторий и задать переменную `PANDASCORE_TOKEN`.
Адаптер `@astrojs/vercel` выбирается сам.

**Свой сервер:**

```bash
docker build -t bdscreens .
docker run -e PANDASCORE_TOKEN=... -p 4321:4321 bdscreens
```

Перед контейнером — любой CDN или nginx, который уважает `s-maxage`.
Без Docker: `DEPLOY_TARGET=node npm run build`, затем `node dist/server/entry.mjs`
(переменные `HOST`, `PORT`, `PANDASCORE_TOKEN`).
