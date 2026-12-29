# Market Checker

The "on/off switch" for the rest of the trading system: checks whether KRX
(Korea) and NYSE/NASDAQ (US) are open today (holidays, early closes) and
publishes that status so other projects (e.g. `kis-trader`) can skip work on
closed days.

Tech: plain Node.js (ESM, `"type": "module"`), `axios` + `cheerio` for scraping,
no framework, no bundler.

## Commands

- `npm run dev` — runs `src/main.js` once, prints current market status
- `npm test` — `node --test` (see `test/`)
- `npm run build:deploy` — runs tests, runs the checker, then commits and pushes
  `docs/index.html` to `origin main`. This performs a real git commit/push as
  part of the npm script — be aware before running it.

## Key files

- `src/main.js` — entrypoint / orchestration
- `src/scraper.js` — fetches exchange holiday/schedule data
- `src/logic.js` — open/closed decision logic
- `src/builder.js` — renders `docs/index.html`
- `src/notifier.js` — Telegram notifications
- `docs/index.html` — the published status page (GitHub Pages serves from `docs/`)
- `.env.local` — Telegram token config

## Gotchas

- If the bot reports "closed" on a real trading day, the holiday data itself is
  usually wrong (site changed format, or API returned stale data) — debug
  `src/scraper.js`, not `src/main.js`.
- `npm run build:deploy` pushes directly to `main`; don't run it casually while
  testing changes.
- Other projects depend on this project's output being correct and fresh —
  changes here have system-wide blast radius.
