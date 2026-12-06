---
name: commit
description: >
  Write a Russian Conventional Commits message compressed to intent only.
  Use for "write a commit", "commit message", /commit or /commit.
---

Write commit messages in **Russian**. Terse and exact. Conventional Commits format. No fluff. Why over what.

## Rules

**Language:**
- All commit messages must be written in Russian.
- Use natural, concise Russian.
- Keep Conventional Commits type prefixes in English.
- Keep technical terms, API names, identifiers, paths and code symbols in their original form.
- Do not translate standard technical identifiers or issue references.

**Subject line:**
- `<type>(<scope>): <краткое описание>` — `<scope>` optional
- Types: `feat`, `fix`, `refactor`, `perf`, `docs`, `test`, `chore`, `build`, `ci`, `style`, `revert`
- Use imperative mood in Russian: «добавить», «исправить», «удалить», «обновить».
- Prefer ≤50 characters, hard cap 72.
- No trailing period.
- Match project convention for capitalization after the colon.

**Body (only if needed):**
- Skip entirely when subject is self-explanatory.
- Add body only for: non-obvious *why*, breaking changes, migration notes, linked issues.
- Explain the reason and impact in Russian.
- Wrap at 72 characters.
- Bullets `-` not `*`.
- Reference issues/PRs at end: `Closes #42`, `Refs #17`.

**What NEVER goes in:**
- «Этот коммит делает...», «Я», «Мы», «Теперь», «В настоящее время».
- «По запросу...» — use Co-authored-by trailer.
- "Generated with Claude Code" or any AI attribution — unless the user's own rule requires an `Assisted-by`/AI-attribution trailer, then add it as a trailer.
- Emoji (unless project convention requires).
- Restating the file name when scope already says it.

## Examples

Diff: новый endpoint для профиля пользователя с объяснением причины

❌
`feat: добавить новый endpoint для получения информации о профиле пользователя из базы данных`

✅
```text
feat(api): добавить GET /users/:id/profile

Мобильному клиенту нужны данные профиля без полной загрузки
пользователя, чтобы сократить расход трафика при запуске.

Closes #128
```

Diff: breaking API change

✅
```text
feat(api)!: переименовать /v1/orders в /v1/checkout

BREAKING CHANGE: клиентам необходимо перейти с /v1/orders
на /v1/checkout до 2026-06-01. Старый маршрут вернёт 410.
```

## Auto-Clarity

Always include body for:
- Breaking changes.
- Security fixes.
- Data migrations.
- Reverting a prior commit.

Never compress these into subject-only — future debuggers need the context.

## Boundaries

Only generates the commit message. Does not run `git commit`, does not stage files, does not amend.

Output the message as a code block ready to paste.

"stop caveman-commit" or "normal mode": revert to verbose commit style.