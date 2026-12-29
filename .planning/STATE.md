# Tickwise: Current state

**Last updated:** 2026-12-29
**Read first in a new session:** this file, then `PROJECT.md` (decisions) and `ROADMAP.md` (detailed phase steps).

## Where we are
**Phases 1 to 3 are done and merged (Phase 3: PRs #17 to #22), and Day Story on the overview (PR #23). Phase 4 (Compare), step 1 is merged too (PR #24). Step 2, battle mode, is merged (PR #25). Step 3, the watchlist, is merged too (PR #26). Step 4, more on the overview, is merged (PR #27). Step 5, dividends, is merged (PR #28). Step 6, news, is merged (PR #29), which completes Phase 4. Fixes to Day Story asked for by the user are merged (PR #30). Phase 5, step 1, the Time Machine, is merged (PR #31). Its chart tools, asked for by the user, are merged too (PR #32). Step 2, the Thesis Tracker, is merged (PR #33). Step 3, the Screener, is merged (PR #34). Step 4, What-if valuation, is merged (PR #35). Step 5, the last one, is merged (PR #36). This completes Phase 5, so every feature planned for the UI works on simulated data. Modals for the thesis and alert forms are merged (PR #38), see “Modals for forms”. Editing alerts, and both forms on the Watchlist, are merged (PR #39), see “More modals”. A bell in the Screener's rows is merged (PR #40), see “Alerts from the Screener”. The frontend is live on Vercel (PR #43). Phase 6 is planned (PR #44), and its step 1, the phone menu, is merged (PR #45). Step 2, types, is merged (PR #46), and so are the API spec for the backend (PR #47) and steady bubbles with stock facts on Theses and Alerts (PR #48). Step 3, index pages, is merged (PR #49), and so are green and red title strips on Top gainers and losers (PR #50). Step 4, ETF pages, is merged (PR #51), and so is a loading sign when the market changes (PR #52). Step 5a, ETFs and indices in the watchlist, alerts and theses, is merged (PR #53). Step 5b, ETFs in the Screener, is merged (PR #54). Step 5c, ETFs in Compare, is merged (PR #55). Step 5d, news on index and ETF pages, is merged (PR #56). Step 6a, pages for REITs and InvITs, is merged (PR #57). Step 6b, both in the watchlist, alerts and theses, is merged (PR #58). Step 6c, both in the Screener, is merged (PR #59). Step 6d, both in Compare, is merged (PR #60). Its run on `main` passed, so 6c and 6d are live. Step 7, ways to invest, is merged and live (PR #61), which completes Phase 6. Phase 7, Pro only, is merged (PR #62), see “Phase 7: Pro only”. Sections that open and close on Data and methods, approved by the user, are merged (PR #63), see “Data and methods: closed sections”. Suggestions in the empty search box, asked for by the user, are merged and live (PR #64), see “Search suggestions”. Previews for shared links, asked for by the user, are merged and live (PR #65), see “Link previews”. A Share button, agreed with the user, is merged (PR #66), see “Share button”.**

## Done so far (session 1, 2026-12-23)
1. **Stack** chosen and reviewed (details and reasons in `PROJECT.md`). Changes made during review:
   - Next.js → Vite + React; monorepo → single app; Biome → ESLint (for import-boundary rules)
   - Removed: Testing Library, Storybook, Motion library
2. **Data plan:** ₹0 now (simulated data + JSON fixtures via a one-time local script); licensed data budget estimate in `PROJECT.md`. Free fundamentals: SEC EDGAR / Finnhub for US; nothing official and free for India (yfinance for development only).
3. **Competitor research** (TradingView, Koyfin, Seeking Alpha, Screener.in, Tickertape, Zerodha Kite, Groww, Finviz/Trendlyne) → market gaps → **feature list** approved (see `PROJECT.md`).
4. **Folder structure** agreed (see `PROJECT.md`). Renames: `components/` → `ui-lib/`, `contracts/` → `schemas/`; kept `routes/`.
5. **Reviewed the Vegapay `bob-card-fe_new` project** (`P:\Important\Projects\Vegapay`). Adopted only: design tokens + lint ban on raw colours, central `endpoints.ts`, per-domain `queries/`, `VITE_DATA_SOURCE` env flag, `CLAUDE.md` + trimmed `.planning/`. Rejected: Nx, `motion/`, `a11y/`, Storybook stories, MUI/CSS-in-JS mix, lodash.
6. **Design:** "Calm Pro" look, dark default, balanced density + Pro toggle. Stock page mockups for **dark and light are both approved**:
   https://claude.ai/artifact/WqV7kTedRRowwTd6xXbpNj
   Key tokens:
   - Dark: bg `#0B0F17`, surface `#121826`, inner `#0F1420`, border `#232C3D`, text `#E6EAF2` / `#C3CAD6` / `#8B95A8`, accent `#2DD4BF`, up/down `#3DDC97` / `#FF6B6B`, MA line `#A78BFA`, warning `#F5C451`
   - Light: bg `#F6F7F9`, surface `#FFFFFF`, inner `#F3F5F8`, border `#E3E7EE`, text `#0F172A` / `#334155` / `#5B6678`, accent `#0F766E`, up/down `#15803D` / `#C62828`, MA line `#7C3AED`, warning `#92400E`
   - Fonts: Inter (UI), JetBrains Mono (prices); tabular numbers
7. **Repo:** git initialised (`main`), private GitHub repo **https://github.com/arjun1237/tickwise** (remote `origin`, SSH). First commit pushed.
8. **Tooling:** MCPs Playwright, Context7 and GitHub added. `gh` CLI logged in via browser (SSH protocol). SSH key set up; git uses Windows OpenSSH (`core.sshCommand`).

## Phase 1, step 1: scaffold (2026-12-23)
- Vite 8, React 19, TanStack Router (file-based, code-split), Tailwind v4, shadcn/ui on Radix. Home and not-found routes only.
- shadcn aliases point into `src/ui-lib/` (`primitives/`, `common/`, `hooks/`, `utils.ts`). Other agreed folders are added when they get their first file.
- Run shadcn with `pnpm exec shadcn add <name>`; `npx shadcn` crashed inside this repo.
- **TypeScript is held at 6.0.x:** `typescript-eslint` does not support 7 yet.
- **TanStack Router packages are pinned to exact versions.** nvm's malware firewall blocks them by bare name because of the May 2026 npm compromise (GHSA-g7cv-rxg3-hmpx). Before upgrading, check the new version against the advisory, then install with an exact version.
- pnpm reports pending "skills" approvals for the TanStack packages; left unapproved.

## Phase 1, step 2: rules and tooling (2026-12-23)
- ESLint 10 (import boundaries, raw-colour ban, React and type-aware rules), Prettier, Vitest. `tests/lint-rules.test.ts` proves the custom rules still report problems.
- Hooks with husky + lint-staged: format and lint staged files at commit, typecheck and tests at push. GitHub Actions runs everything plus the build on PRs.
- **Not lefthook:** Windows Smart App Control blocks its unsigned binary, and pnpm blocks its install script.
- **`eslint-config-prettier` uses `^10.2.0`; the lockfile holds 10.2.0.** nvm's firewall blocks it by bare name (npm compromise, July 2025: GHSA-f29h-pxvx-f335). Check the advisory before updating it.
- `CLAUDE.md` holds the coding rules, including the loading and code-splitting approach.
- `Skeleton` and `Spinner` primitives, and a `loading` prop on `Button`.
- shadcn MCP in `.mcp.json`, run through pnpm.

## Phase 1, step 3: design tokens (2026-12-24)
- `src/styles/theme.css` holds every colour from the approved mockups, for both themes. `tests/theme.test.ts` checks that both themes define the same tokens and that text has at least 4.5:1 contrast.
- Added from the mockups: `header`, `inset`, `up`, `down`, `warning`, `chart-grid`, `chart-ma`. Removed shadcn's unused `sidebar-*` and `chart-1` to `chart-5`. Choose series colours for comparing stocks in Phase 4.
- Spacing is Tailwind's 4px grid, which the mockups follow. Pages are an eighth denser (`main` in `theme.css`).
- `src/stores/preferences.ts` (Zustand, localStorage) keeps the theme. `src/app/theme.ts` applies it to `<html>` and follows other tabs. A small script in `index.html` applies it before first paint; keep its key and shape in step with the store.
- `useChartColors()` in `ui-lib/charts` gives charts the token values and updates on a theme change.
- `Segmented` in `ui-lib/common` is the shared selector for market, horizon and experience level.
- The blue/orange palette was removed on 2026-12-24 at the user's request: green/red only.
- Dev server prefers port 3000 and moves to the next free port if it is taken, so Playwright checks can run beside the user's server.
- Enabled buttons show a pointer cursor through one base rule in `theme.css`.

## Phase 1, step 4: fake backend (2026-12-24)
- The user chose **real stock names** with simulated prices. `__root.tsx` shows a "Simulated data" label on every page; keep it when the app shell arrives in step 6.
- 30 Indian and 30 US stocks in `src/mocks/fixtures/*.json`. `basePrice` is a rough level for the simulator, not a market price.
- `src/mocks/simulator/prices.ts`: every price depends only on the stock and the time, so quotes, candles and the live stream agree.
- `src/lib/schemas/market-data.ts` is the API contract. `src/data` has the client, queries and one shared, reconnecting WebSocket (`useLiveQuotes`).
- MSW 3 answers `/api/*` and `/api/stream`. It loads only when `VITE_DATA_SOURCE=simulated`, set for development and production. After upgrading MSW, run `pnpm exec msw init public`.
- Delays, failures and a replay clock: `simulation` in the browser console (see `README.md`).
- `SectionBoundary` in `ui-lib/common` gives a section its skeleton and its error state with retry.

## Phase 1, step 5: market layer (2026-12-24)
- `src/lib/market`: `markets.ts` (currency, locale, hours, main indices), `symbols.ts` (reads `NSE:RELIANCE`), `holidays.ts` and `sessions.ts`. `marketStatus()` is ready for the market clock in step 6.
- `src/lib/format/numbers.ts`: prices, percentages, and lakh/crore or M/B amounts. Use `direction()` to pick the up/down colour, so a move that rounds to 0.00% stays neutral.
- Holidays: US 2026 to 2028 from NYSE's own page. India 2026 and 2027 from brokers' lists, as NSE's site didn't answer. The 2027 ones cite NSE circular NSE/FAOP/78112. Earlier years have none, so simulated history trades on every weekday before 2026.
- NSE's closing auction (15:30 to 15:40 since 7 December 2026) and weekend sessions such as Muhurat trading are left out.
- The simulator also prices the six main indices and skips holidays.

## Phase 1, step 6: app shell (2026-12-24)
- `src/app/app-shell.tsx` frames every page: "Simulated data" label, top bar, `<main>`. Pages don't render their own `<main>`.
- The navigation has its own row under the controls. The mockup had it inline, but with the Watchlist link and theme toggle it no longer fits.
- The market is saved with the theme in `src/stores/preferences.ts`. On a stock page the top bar follows the stock's market, and switching market there goes to the overview.
- Stock pages are at `/stocks/NSE:RELIANCE`. Pages not built yet use `src/app/planned-page.tsx`; delete it when the last one is replaced.
- Pages are denser than the frame around them: `main` in `theme.css` shrinks Tailwind's spacing unit by an eighth (`theme.css`). The top bar keeps its size.
- Search (`/` to focus) covers both markets. Its ranking is in `src/lib/market/search.ts`. It is hand-written, so there is no `cmdk` dependency.
- Tab titles come from each route's `head`, through `pageTitle()`. `index.html` has no title on purpose.
- Phones show only "NSE open" or "NSE closed" in the clock, without the time.

## Phase 1, step 7: first screens (2026-12-24)
- `features/overview`: index tiles, mood meter, sector heatmap, top gainers and losers. `features/watchlist`: the list and the star button. The routes combine them.
- `src/lib/market/overview.ts` holds the calculations. The mood score is the average of three equal parts: share of stocks up, average move (±2% is the limit), and how close prices are to the day's high.
- Stocks now have `sharesOutstanding` in the contract, for company value. The fixture figures are rough, from memory, like `basePrice`.
- The heatmap uses ECharts through `ui-lib/charts/treemap.tsx`, loaded lazily (150 kB gzipped). Set `animation: false` on the series, not the chart, or live redraws leave boxes overlapping. Labels in small boxes are cut off; the tooltip has the full text.
- The heatmap is drawn on a canvas, so the keyboard can't reach its boxes. Screen readers get a summary by sector, and search reaches every stock.
- The watchlist is in IndexedDB through Dexie (`src/data/storage`). New table layouts need a new version number there. It shows both markets, the selected one first.
- `SectionBoundary` takes a `resetKey`, so an error for one market doesn't stay after switching to the other.

## Phase 2, step 1: indicator library (2026-12-24)
- `src/lib/indicators`: SMA, EMA and Supertrend in `trend.ts`, RSI and MACD in `momentum.ts`, ATR and Bollinger Bands in `volatility.ts`, VWAP in `volume.ts`. Written by hand, without a dependency.
- Each takes `Candle[]`, oldest first, and returns one value per candle, `null` until there is enough history. Those with several lines return an object of such lists.
- A test checks that no indicator looks ahead, which the Phase 3 backtests rely on. Include every new indicator in it.
- EMA, RSI and ATR start from a plain average, so their first values depend on where the candles start. Load more candles than the chart shows.
- RSI is 50 for a price that never moved. Some other tools show 0 or 100.
- VWAP starts again each session, so offer it only on intraday timeframes. It has no value for indices, which have no volume.

## Phase 2, step 2: live chart (2026-12-24)
- `features/chart` is the price chart on the stock page. `ui-lib/charts/time-chart.tsx` wraps Lightweight Charts 5 and knows nothing about stocks. Both load lazily.
- `indicators.ts` holds names and pane sizes and stays light; `plots.ts` calculates and draws. To add an indicator: its id in `lib/schemas/chart.ts`, then those two files.
- `withQuote()` in `lib/market/candles.ts` adds live quotes to the loaded candles. They reload every minute (every 5 minutes from 1D up) to correct what the stream missed. Weekly and monthly volume only changes on a reload.
- Timeframe, type and indicators are in `stores/chart.ts`, the same for every stock. Named layouts are in IndexedDB (`data/storage/layouts.ts`, table version 2).
- Indicators always use the real candles, also with Heikin-Ashi, which marks the real price on the axis.
- Indicator settings are fixed. No new colour tokens: a blue line was rejected because colour-blind users can't tell it from the purple one.
- The TradingView logo on the chart meets the library's licence. Keep it, or link to tradingview.com elsewhere.
- The keyboard can't reach the chart itself. The values of the latest candle are above it as text.

## Phase 2, step 3: quote header (2026-12-24)
- `features/quote`: name, live price, change, day and 52-week ranges. `layout.ts` holds the grid that the header and its skeleton share.
- The 52-week range comes from the daily candles (`yearRange()` in `lib/market/ranges.ts`), so the contract didn't change. It shares its request with the daily chart; on other timeframes it loads those candles itself. It has its own skeleton and error state.
- When the stock changes, the whole old header stays, dimmed, until the new price is there. A name never stands above another stock's price.
- The only action is Watchlist. Compare and Start a thesis came with their features, through the `action` prop. Add Set alert the same way (Phase 5, step 5). There are no buttons that do nothing.
- The mockup's "Large cap" label is left out: it needs a definition per market, and the share counts are rough.

## Phase 2, step 4: fundamentals (2026-12-24)
- `features/fundamentals`: six ratio tiles, a 5 or 10-year table and shareholding. One request, `/api/fundamentals`, with its contract in `lib/schemas/fundamentals.ts`.
- The ratios are in `lib/valuation/ratios.ts`. They are null where they would mislead: P/E for a loss, debt for financial companies. The tiles follow the live price and have their own error state, so the table works without a price.
- Sector figures are medians that the API sends, worked out from the stocks Tickwise covers in that market. With fewer than three companies there is no comparison, as for Energy in India. More stocks would fix that.
- `src/mocks/simulator/fundamentals.ts` invents the accounts. Profit follows the simulated price with a delay, so P/E stays between about 8 and 65. Shareholdings are random: HDFC Bank has promoters here, for example. All US companies end their year in December.
- The banner now says "Only the company names are real", as more than the prices is invented.
- `formatAmount` drops decimals from 1,000 units up: ₹19,34,452 Cr.
- Table only, without charts, as in the mockup.

## Phase 2, step 5: footer and information pages (2026-12-24)
- The first footer only repeated the top bar, and the user doubted it. We compared 12 finance sites (TradingView, Screener.in, Zerodha and others): almost all link to About, help, privacy and terms, and many name their data source and the risks.
- `src/app/footer.tsx`: links under Product, Learn and Tickwise, the risk text, the simulated data note and the copyright line. Product lists only pages that work.
- New pages: How it works, Glossary, Data and methods, About, Disclaimer and Privacy. `src/app/info-page.tsx` has their shared layout, and the text is in the route files.
- **Keep the text true.** Update Data and methods when a calculation or indicator changes, Privacy when something new is stored or sent, and About when a planned feature is built. Real data changes nearly all of them.
- Checked for Privacy: the app sets no cookies and sends no requests to other servers.
- The disclaimer says Tickwise isn't registered with SEBI or the SEC. Change it if that changes.

## Phase 2, step 6: explanations and Learn page (2026-12-24)
- The user asked for this before Horizon Lens: explain terms where they appear, plus an educational page with detailed drawings and all abbreviations.
- `src/lib/glossary.ts` holds every term, what it stands for and its lesson. The "?" (`HelpTip` in `ui-lib/common`) and the glossary page both read it. It opens on a click, because hovering doesn't work on phones.
- `features/learn` has six lessons. The drawings are SVG in theme colours, 340 units wide so that text stays readable on a phone. The indicator drawings use `lib/indicators`, so they match the real chart.
- `features/learn/contents.ts` holds the titles of all lessons and topics, for the headings and the linked list at the top of the page. A test checks that every term's lesson link is in it.
- `info-page.tsx` moved to `ui-lib/common`. Text pages are 768px wide so that lines stay readable. Learn and Glossary set `wide`: from 1280px up, Learn has its list in a column on the left that follows the reader, and Glossary has two columns.
- Add explanations for new terms with each new feature, such as buy zones and win rate in Phase 3.

## Phase 2, step 7: Horizon Lens (2026-12-24)
- The user asked to follow common market practice, so: each horizon has standard defaults, remembers the user's changes, and a saved layout changes only the current horizon.
- Defaults are in `defaultSetups` in `lib/schemas/chart.ts`: Day 5m with EMA 20, VWAP, RSI; Month 1D with EMA 20, EMA 50, RSI; Year 1W with EMA 50, SMA 200, RSI. Data and methods lists them too. The mockup's EMA 9, pivots, 40-week SMA and valuation band aren't built, so they are left out.
- `features/horizon` has the lens and the note that replaces the fundamentals in Day. The stock route combines them. "Reset chart" shows when a horizon differs from its defaults.
- `stores/chart.ts` holds the horizon and one setup for each. The single setup saved before moves to Month.
- The texts in the lens describe the purpose, not the settings, as the user can change those.
- `Segmented` options can have a `description`.
- Phase 3: read the horizon from `useChartStore` for the buy zones.

## Phase 2, step 8: smoke tests (2026-12-25)
- `@playwright/test` 1.66.1, pinned to the exact version. The user approved it after a check against the OSV advisories. Repeat that check before upgrading.
- `pnpm test:e2e` builds the app, serves it on port 4173 and runs `tests/e2e`. It takes about 20 seconds. It uses the installed Chrome, so there is no browser to download.
- Covered: both markets, search to a live stock page, Horizon Lens, a failing section with retry, the watchlist, every navigation and footer link, and no sideways scrolling on a phone.
- They run on each PR but not at push, to keep pushing fast. A failed run on GitHub keeps its report for 7 days.
- `test` in `tests/e2e/app.ts` fails on any console error. A test that causes one on purpose empties `errors` at the end.
- No retries, on purpose. Three repeats of every test passed. If one becomes unreliable, find out why.
- Breaking the saved horizons, the retry button and a footer link on purpose each failed the right test.

## Phase 3, step 1: backtest engine (2026-12-25)
- The user left the details of the signals to Claude, with one request: don't only copy others, make each feature user friendly and the best in the market.
- `src/lib/signals`: `rules.ts` has the settings for each horizon, `trades.ts` simulates the trades, `receipt.ts` sums them up, and `findSignal()` in `backtest.ts` combines them. Nothing shows it in the app yet.
- Pass only finished candles: `finishedCandles()` in `lib/market/candles.ts` drops the one still forming.
- `rules.ts` fixes the timeframe. The signal belongs to the horizon, also when the user changes the chart's timeframe.
- The verdict treats trades of one stock as independent. Trades of many stocks move together, so don't reuse it unchanged for the combined receipt in step 3.
- Five mistakes made on purpose, two of them looking ahead, each failed a test.

## Phase 3, step 2: buy zone panel (2026-12-25)
- `features/signals` is the panel beside the chart (below it on narrower screens), as in the mockup. It shows the zone, where the price stands, stop-loss, target and longest hold, or why there is no zone. In both cases a checklist shows which conditions are met.
- `findOutlook()` in `lib/signals/outlook.ts` finds the zone or the reason. A test checks that it agrees with the backtest.
- `data/queries/outlook.ts`: `useOutlook` for the panel, and `useBuyZone` for the chart, which never holds the chart up or breaks it.
- The zone comes from the same 1,000 candles as the chart, so it needs no extra request at the default timeframe. Only the receipt needs the longer history.
- `ui-lib/charts/band.ts` draws the shaded band. On the rule's own timeframe, the chart makes room for the stop-loss and target. On others it doesn't, as the candles could look flat.
- "Now" is the time of the latest quote, not of the computer, so that it also works with the replay clock.
- The mockup's confidence label and earnings note are left out: the first belongs to the receipt, and there are no earnings dates in the contract.
- Learn has a lesson about buy zones, and the glossary a Signals group.

## Phase 3, step 3: signal receipts (2026-12-25)
- `ReceiptPanel` in `features/signals`, across the page below the chart: a verdict in words, the win rate with its likely range, four figures, and every past trade. A trade that is still open is shown apart and isn't counted.
- `data/queries/record.ts`: `recordQuery` loads 5,000 candles, tests them and keeps only the result. It loads the quote before the candles and uses its time as "now". The other way round, a half-finished candle could count.
- Below 30 trades there is no win rate, and `marketRecordQuery` tests all stocks of the market, three at a time. It has its own skeleton and error state. For Year this is always the case.
- `combineReceipts()` weights buying at any time by each stock's trades, so both sides hold the same mix of stocks. It has no verdict or likely range on purpose, as stocks move together.
- Measured in the browser: a receipt in 1 to 2 s, the whole market in about 3 s. Nearly all of it is the simulator making up prices, in blocks of about 0.12 s. With a real backend, let the server do the market test instead of sending 30 histories.
- The verdict is per stock, so by luck a few stocks look better or worse. Reliance is "worse" in Month at the moment. The texts say so.
- Learn has a topic on reading a receipt, and Data and methods the exact rules.

## Phase 3, step 4: plain words, risk and FOMO checks (2026-12-25)
- `ReadingsPanel` in `features/chart`, below the chart: what each indicator on the chart says, at the chart's timeframe. `lib/indicators/readings.ts` reads the values, `reading-words.ts` words them. A new indicator needs both. It counts which way they point but gives no "strong buy" verdict on purpose, as the indicators share the same prices.
- `features/reality-check` has the other two, below the receipt. The calculations are in `lib/signals/risk.ts` and `run-up.ts`, the hooks in `data/queries/reality.ts`.
- **Risk reality check:** the user enters an amount and the most they can accept to lose. It shows what past falls within the holding time would have done to it, and which amount fits. It uses the lowest point on the way, not the end. Day uses daily candles, as three weeks of 5-minute ones hold too few days.
- **FOMO check:** whether the latest move is among the stock's biggest 10% up or down, and how often the price was higher after such moves, beside any other moment. Under 10 past cases it gives no share, which is nearly always so for Year.
- The amounts are examples until the user changes them (₹50,000 and ₹2,500, or $1,000 and $50). They are kept per market in `stores/risk.ts`.
- Learn has two new topics in the risk lesson, and the glossary "Bad stretch" and "FOMO".

## Phase 3, step 5: change beside the ranges (2026-12-25)
- The day range shows the change since the open, as the change since the previous close is already beside the price. The two can point in different ways after a jump at the open.
- The 52-week range shows the change from the close a year ago, and nothing for a stock with a shorter history.

## Phase 3, step 6: stronger similar companies (2026-12-25)
- The heading was "Stronger similar companies" until the user asked for another one. It is "Similar companies" now.
- `features/peers`, below the buy zone: up to two companies with clearly stronger ratios, and where they are weaker. It names nothing if none is clearly stronger. It is a comparison and not a suggestion to buy, because of the rule on advice. Hidden in Day, like the fundamentals.
- The rules are in `lib/valuation/peers.ts`: same sector first, then half to twice the market cap. Ratios across sectors compare badly, so size only fills up what the sector leaves empty.
- New endpoint `/api/ratios` with the ratios of a whole market in one request. The Phase 5 screener can use it too.
- Added after looking at Screener.in, Trendlyne, Seeking Alpha and others: the market cap, the price over a year, the years when profit rose, the place of this stock in its sector, and a watchlist star. The first three don't decide which companies are listed. A single grade was left out on purpose, as it hides the reasons and reads like advice.
- The full table with columns to choose belongs in Phase 4. Add a "Compare these" link here then.
- The list has no fixed height, as it holds none, one or two companies. Its skeleton has room for two.

## Day Story on the overview (2026-12-25)
- The user found the overview dull and asked for a unique feature above the heatmap, which stays.
- `DayStory` in `features/overview` plays the latest session in about 25 seconds, with bubbles, a timeline to drag and chapters that say who moved the market. It never starts by itself.
- Researched first: ChartRow animates bubbles over months, Trade Ideas replays a day as a race, and StockMojo lists who moved the index. None of the pages checked splits a day into chapters and explains them.
- `lib/market/day-story.ts` finds the turning points and who moved the market. It says who, never why, as there is no news in the data. A turn is 20% of the day's range: on ten weeks of simulated days, 30% left more days with a single chapter.
- The line is the average of our 30 stocks by value, not the index, so the two can differ. The label says "All 30 stocks together".
- Every bubble shows its ticker, with an ellipsis when it doesn't fit (user request, 2026-12-25). The smallest radius is 18 px for that, and 12 px when it is crowded.
- Pointing at a bubble, or focusing it, opens a card with the stock at the moment shown. The card is dark in both themes, as a white one didn't stand out. The rest of its sector stays bright, which the card and the line below explain, as the user wondered why.
- `lib/bubbles.ts` places the bubbles. The horizontal position is exact, the height only makes room. **Each keeps its height and size while prices change** (user request, 2026-12-28), so bubbles only move sideways and can pass over each other, small ones in front. `planLanes` picks heights that suit the whole day so far. `freeHidden` moves a single bubble if a bigger one nearly covers it at the latest prices: a few dozen times a trading day in the simulation. Before, nearly every bubble moved at every price change. Narrow screens show the 15 most valuable companies.
- At the user's request, the top gainers and losers are beside it from 1280 px, and the heatmap has the full width below. On narrower screens they are under it, as the story would lose its names.
- New endpoint `/api/day` with a market's session in five-minute steps, so that it takes one request instead of 30.
- The heatmap now reaches its strongest colour at 2% instead of 3%, as most moves are below 1%.

## Phase 4, step 1: stock comparison (2026-12-25)
- `features/compare` on `/compare`: performance, figures side by side, and the P/E against the sector, for up to 5 stocks of one market.
- **One market only**, at the user's request: they don't want Indian stocks compared with US ones. The first stock decides the market, and a link that mixes them says what it leaves out. The top bar follows the market of the comparison.
- The address holds everything: `/compare?stocks=NSE:TCS,NSE:INFY&range=5Y`. Nothing is stored. `router.tsx` keeps `:` and `,` readable in all addresses.
- `lib/market/performance.ts` starts all stocks on the same day. Dividends came with step 5.
- Beyond the usual line chart: the worst fall on the way, what 10,000 became, and whether a higher or lower price goes with higher or lower ROE.
- `findStrongest()` in `lib/valuation/peers.ts` marks the best figure with the same rules as similar companies. Market cap and dividends are never marked.
- Five new tokens `--series-1` to `--series-5`. Every pair was checked for colour blindness in both themes, so don't change one alone. A stock keeps its colour while others come and go, but a reload can assign them anew.
- `TimeChart` has `fitWithSpace`: all data at once, without zooming. `StockSearch` takes a label and symbols to leave out, and only the top bar has the `/` shortcut.
- Links to it: the stock page's Compare button, similar companies, and the footer.
- Give a sideways-scrolling table `relative`. Otherwise its hidden screen reader text widens the page on phones.

## Phase 4, step 2: battle mode (2026-12-25)
- `BattlePanel` in `features/compare`: two of the compared stocks in six rounds (P/E, ROE, debt, EPS growth, years profit rose, price over a year), with a score and a radar. With three stocks or more, the user picks the two, and the address keeps them as `battle=`.
- The rules are in `lib/valuation/battle.ts`. The first four rounds use the same rules as `findStrongest()`, so they never contradict the marks in the table below. Swapping the stocks never changes who wins.
- It names what each stock is ahead on, and never an overall winner, because of the rule on advice. A round without a figure for both isn't counted.
- The radar shows the share of the market's other stocks that each one beats, as raw ratios have no common scale. A missing factor loses its axis instead of looking like the worst.
- The radar is plain SVG (`ui-lib/charts/radar.tsx`) and not ECharts as first planned: one shape isn't worth loading a chart library on this page.

## Phase 4, step 3: a watchlist that remembers (2026-12-25)
- Research: Zerodha Kite has notes on a watchlist, but users complain that a note is lost when the stock is removed. "Since added" exists in small apps. "Since you last looked" was only found in small open-source projects, though not every big app could be checked. Studies link frequent checking to worse decisions about risk, and show that people buy what grabs their attention. So a calm day says so, and no change is presented as a reason to act.
- The rules are in `lib/market/watching.ts`. A move is judged against what is usual for that stock and time.
- `stores/visits.ts` remembers what the list looked like on the last visit, per market. Being away for four hours starts a new visit, so a reload keeps the same summary.
- The price and the reason are saved with the stock in Dexie. Stocks from before that use the close of the day they were added.
- "Moved the same way on 62% of days" stands for the correlation, as beginners can read it. Simulated stocks share only a market move, so the warning from 75% never shows with them.
- The buy zone in the list is always the one for Month.

## Phase 4, step 4: more on the overview (2026-12-25)
- **Unusual moves are inside the gainers and losers**, not in a section of their own as first planned. Over 250 simulated days, about 90% of the moves of twice the usual size were already among the six gainers and six losers. The rows say "Biggest rise in 4 months" instead of the symbol, and one line below them sums up the day and names the rest. At the user's request, that line is only there when something is unusual, so it has no skeleton.
- When 20% of the stocks have an unusual move, the line says that much of the market is moving. That was 7 to 12 days a year.
- **"How sectors have done"** and not "Where the money moved": price changes don't show money flows. A sector with a single company names it. The row for all stocks stays on top to measure against.
- **Near means 2%.** With 5%, a typical day lists 14 of the 30 Indian stocks. An empty list is common, mostly for lows. It stays and says so: hiding it was tried, and the user wanted it back. A monthly high and low was tried on paper and rejected: about half of all stocks are near one on a typical day.
- The heatmap is at the bottom of the page, at the user's request.
- Barchart ranks moves by standard deviations and Finviz has sectors by period, both without explanations. George and Hwang found that stocks near their high did better later in the US (0.45% a month), but Tickwise doesn't say so on the page, as it would read like advice.
- The rules are in `lib/market/past-year.ts`. New endpoint `/api/year`: a year of closes for a whole market in one request, without today, so live quotes complete it. The simulator keeps the result until a new session opens. It runs in the page, so it pauses after each stock and skips days that can't hold the high or low. The first version did it in one go and froze a slow machine for over ten seconds, which only the checks on GitHub noticed.
- The gainers and losers don't wait for the year. Without it they show the symbols as before.
- Real prices have more extreme days than simulated ones. Check the limits again with real data.

## Phase 4, step 5: dividends (2026-12-25)
- New endpoint `/api/dividends`: every past payment of a stock with its ex-dividend date. Amounts must be adjusted for later splits, like the prices. `data/queries/dividends.ts` has the hook.
- **Compare:** "Include dividends" puts each payment back into the same stock at the close of its ex-dividend date (total return). The address keeps it as `dividends=true`. It is off by default, as price charts elsewhere leave dividends out. The table shows what they added, and the summary says when another stock led by price alone. The battle and the price over a year stay without dividends.
- **Stock page:** `DividendSection` in `features/fundamentals` has the dividend per share for ten years (five on phones), the share of the profit paid out, and the last four payments. The payments have their own error state. The bars are plain HTML, as one simple chart isn't worth loading a chart library.
- **Simulator:** Indian companies pay after the year's results, and about 60% also pay a part before the year ends. US companies pay every quarter, from the profit of the year before. Payments never depend on later results, and those for a year add up to `dividendPerShare`. That changed the simulated yields a little.
- Simulated prices don't drop on the ex-dividend date, as real ones tend to. Data and methods says so.
- Upcoming dividends aren't shown, as the endpoint only has past ones.

## Phase 4, step 6: news (2026-12-25)
- `features/news` has `NewsBanner` (a moving line right below the "Simulated data" note, at the user's request: "Market news" on every page, as the user asked on 2026-12-27, and "Stock news" on stock pages, with a label in another colour (`company`) and "All news", which scrolls down to the section. It sits in `app-shell.tsx`. A panel by the heatmap was tried first) and `CompanyNews` (stock page, at the end, in every horizon). The hooks are in `data/queries/news.ts`, the rules in `lib/market/news.ts`, and the endpoint is `/api/news`, for a market or a symbol.
- **Sample stories:** each headline is about a topic that the Learn page explains, and links there. So there are no dead links and no invented events. The API marks them with `isSample`, which shows the "Sample" label and the note below the list.
- The company list says when a story came out compared with trading hours, and the price since the last close before it. It never says that a story was the reason. The stories don't wait for the prices.
- **The moving line** (`use-marquee.ts`) has a pause button, as WCAG 2.2.2 asks for. It stops under the mouse and the keyboard, and is then a normal scrolling list. It starts paused for people who prefer less motion, and rests while it is out of view. Moving takes about 12% of a processor core without a graphics chip. That made browser tests time out on a slow GitHub machine, so they run with reduced motion, except for the news test. Its look follows financial TV: a solid label and a calm band. A strong indigo background was tried and rejected.
- The links to Google News and NSE or SEC filings stay when the stories fail to load. All links open a new tab and send no referrer.

## Phase 5, step 1: Time Machine (2026-12-27)
- Research: games that hide the stock's name and ask up or down exist (Ticker League, Bull or Bear Chart Challenge), and TradesViz hides the date. None of those found asks how sure the player is. So Tickwise does, and shows over time whether "75% sure" comes true 75% of the time. Moore, Swift and colleagues found that training reduces overconfidence, in political forecasts. Nothing was found that shows the same for stock prices, so the page doesn't claim it.
- `features/time-machine` on `/time-machine`, with the rules in `lib/practice`: `round.ts` picks the day, the clues and the outcome, `score.ts` the points and the verdict. Calls are saved in Dexie (`calls`), for both markets together, as the score is about the user and not about stocks.
- **Points** are a Brier score moved so that a guess earns 0. A test checks that honesty pays best. Don't change the numbers without it.
- **Mystery stock** hides the name, the dates and the real prices (100 = the day of the call). **Choose my own** shows them and isn't scored, as the user may know what happened.
- "How often it rose before" is the first clue on purpose: it is the best starting point, and people tend to ignore it. No clue looks past the day of the call, which a test checks.
- The verdict needs 20 calls that aren't guesses. Always saying "higher" is shown beside the user's own result to measure against.
- The chart carries the price of the call forward as a dashed line. That also keeps the space for the future: Lightweight Charts lines up with the last real value, so empty points alone left the space on the wrong side.
- A round that is open is lost on a reload. Only finished calls are kept.
- With real Indian prices, see the note on SEBI in `ROADMAP.md`: `momentRange()` is the place to leave out recent days.

## Phase 5, step 1b: Time Machine chart tools (2026-12-27)
- Asked for by the user: line and Heikin-Ashi charts, indicators, and a drawing pad with straight lines and scribbles.
- **No look-ahead:** `round-chart.tsx` cuts the candles at the last day shown, and works everything out from those. Don't calculate once and hide the end: Supertrend's colours look one candle ahead.
- Chart type (one for each span) and indicators are kept in `stores/practice.ts`, apart from the stock page's chart. A year starts as a line, because hundreds of candles are too thin to see well.
- `lib/indicators` has the catalogue, the plots and the price series for both charts. `IndicatorMenu` comes from the chart feature through the route.
- **Drawings** (`lib/drawing.ts`, `ui-lib/charts/strokes.ts`, `stroke-layer.tsx`, `drawing-tools.tsx`) work on the stock page too, on every pane. A place is a candle's time, an offset in candles and a value, not a position in the list: the stock page drops old candles as new ones come. In the Time Machine they last for one round. On a stock page they belong to the stock and timeframe (`stores/drawings.ts`) and last until a reload. The colour is saved. The layer that catches the pointer exists only while a tool is chosen, so phones can scroll otherwise. The browser joins quick movements into one event, so the layer reads `getCoalescedEvents()`. Without it, quick loops were lost. Drawing needs a mouse, pen or finger; there is no keyboard way.
- **Zooming while drawing** (asked for by the user): the layer passes the wheel and trackpad on to the chart, so only dragging is taken over. Drag, Line and Scribble are one group with one always on; Drag means no tool. The pointer is a plus sign for Drag and a pen for the other two. A stroke doesn't switch the tool off. No pinch zoom while drawing, on purpose, as two fingers can draw two strokes.
- **Zoom buttons** (`ui-lib/charts/zoom-buttons.tsx`, `lib/chart-zoom.ts`) are on the stock chart only, as the Time Machine always shows the whole period. They keep the latest candle in place while it is in sight, otherwise the middle. Reset also undoes a stretched price axis.
- At 360 px the drawing buttons only just fit on one line, so phones show them without icons. Check that width before adding another.

## Phase 5, step 2: Thesis Tracker (2026-12-27)
- Research, two quick searches only: Trendlyne alerts when a stock enters or leaves a screen. No big app was found that ties alerts to the user's own reason. Vendor blogs advise fixing the conditions in advance and keeping the original text.
- `features/thesis` on `/theses`, with one thesis per stock. `?stock=NSE:TCS` shows its thesis, or the form if there is none. The rules are in `lib/thesis`: `conditions.ts` (the checks), `suggestions.ts` (common reasons and first limits), `thesis.ts` (edits and their history), `words.ts`.
- **Nothing about a break is stored, except which one was seen.** `judge()` goes through every close or yearly result since the condition was added, so a break is found with its date even if the app was closed. A new limit starts again from that day.
- **Closes only**, so a dip during the day breaks nothing. The card says if the live price would change the result at the close.
- A condition that was never true is "Not true yet" and can't break. A ratio that is missing because of a loss counts as not true.
- New in the contract: `publishedOn` for each financial year, as a break needs a date and the P/E needs the profit known on that day. SEC EDGAR has filing dates. Check that the provider for India does too.
- **Alerts in this step:** a count in the navigation, a notice on every page (closing it lasts until the next load) and the stock page's button. They stop with "Mark as seen". No browser notifications, no sound and no alert centre: step 5 can build on `useBreaks()`.
- Facts reload every 15 minutes for each thesis, on every page. Measure that again if people keep dozens of theses.
- To see a break, start a thesis with a strict limit under a fixed clock and move the clock on, as `tests/e2e/theses.spec.ts` does.
- History before a thesis is about four years of closes, which also limits how far back a break can be found.

## Phase 5, step 3: Screener (2026-12-27)
- Research, two quick searches read as summaries only: TradingView and YCharts have help pages about empty results, and YCharts advises removing filters one by one. Trendlyne alerts when a stock enters or leaves a screen. So Tickwise names the filter that holds back the most, and shows who joined and left.
- `features/screener` on `/screener`, with the rules in `lib/screener`: `filters.ts` (limits, matches, what each filter does, just missed), `measure.ts` (all figures of a market), `words.ts`, `link.ts` (the address), `ideas.ts` (screens to start from).
- **Measured in the browser**, without the simulated delay: a year of closes for 30 stocks takes 0.9 s the first time and 5 ms after that, 6.2 s and 22 ms on a processor 6 times slower. Nearly all of that is the simulator making prices, which a real server would do. RSI, two averages and MACD take 10 ms (54 ms). 1,000 candles for each stock would take 1.4 s (10.7 s). So there is no Web Worker, no new endpoint, and no TanStack Table or Virtual. Measure again with a full market.
- `/api/year` only has closes, a high and a low. Filters for volume, ATR and Supertrend need more, so they were left out.
- 265 closes give the same RSI as 1,000 to six decimal places.
- **One market at a time.** The address holds the market with the filters, and the top bar follows it. Switching the market keeps the filters except the market cap, as the currency differs. Saved screens belong to a market.
- The filters aren't shared with `lib/thesis`: a thesis checks one stock over time, a screen many stocks now. Both compare figures as they are shown.
- A stock without a figure is named with the possible reasons. Banks have no debt figure, for example.
- Limits are typed into the address with `replace`, so the back button undoes whole filters and not single keys.
- "Mark as seen" is a button on purpose, like in the Thesis Tracker, so a glance doesn't clear the changes.
- The limits of the ideas are rules of thumb, checked to find something in both simulated markets on six dates. They weren't backtested, and the page says so. Check them again with real data.
- `SortHeading` moved from the watchlist to `ui-lib/common`.
- With storage blocked, filtering still works and the page says that screens can't be saved.

## Phase 5, step 4: What-if valuation (2026-12-27)
- Research, a few searches read as summaries only: GuruFocus has a reverse DCF beside its calculator, starts from growth over ten years held between 5% and 20%, and also shows a figure for State Bank of India. StockAnalysis shows no value without positive free cash flow. Damodaran prefers dividend models for banks, as their cash flow is hard to measure.
- `features/what-if` on the stock page, below the fundamentals and hidden in Day like them. The rules are in `lib/valuation/what-if.ts`.
- **No free cash flow in the data**, and nothing invented for it. A share is worth its dividends and its price at the end (profit per share × P/E), at the return the user wants. The section says what that misses. If real data brings cash flow, offer it as a second basis and don't replace this one: it wouldn't work for banks.
- **It starts at the growth in the price**, so the first result is the price itself. Until something is moved, the growth follows the live price. Moving another slider first fixes the growth, as otherwise the worth would never change.
- **The P/E at the end starts at the sector**, then the 5-year average. With today's P/E, the growth in the price is nearly the same for every stock: the wanted return less the dividends. On the simulated stocks it now runs from about 2% to 20% over ten years.
- **After a loss** it shows the profit per share the price needs. No simulated company makes a loss, so this was checked by changing the answer of `/api/fundamentals` in the browser, and the calculation by unit tests.
- **Financial companies** also get the growth that their kept profit pays for, and a warning about bad loans.
- The other stocks are compared over three years, because `/api/ratios` has no longer growth.
- The wanted return (per market) and the years are kept in `stores/what-if.ts`, the growth and P/E aren't. 12% and 10% are round numbers without a source. The pages say so.
- On narrow screens the result sticks to the bottom while the sliders are in view.
- **Order of the stock page**, at the user's request: the fundamentals and the what-if valuation come right after the chart and “In plain words”, then the receipt, the risk checks and the news. The buy zone has a button to its receipt, as that is further away now. `goToSection()` in `ui-lib/common` does the jump, also for “All news”.
- `SliderField` (`ui-lib/common`) and `MarkStrip` (`ui-lib/charts`, from the Screener) are shared now.

## Phase 5, step 5: why did it move, alerts, market clock (2026-12-27)
**One PR for all three parts**, with the commits grouped by part: they all edit the stock page, the top bar and the same text pages, so separate PRs would conflict.

**Part 1, “Why did it move?”: built and checked in the browser**
- Research, quick searches read as summaries only: Yahoo, Fidelity and TC2000 mark events on charts. None was found that says whether the day was unusual for the stock, or that nothing is known.
- `lib/market/day-events.ts` has the rules, `data/queries/events.ts` the sources, `features/chart/moves-panel.tsx` the panel below the chart, and `event-marks.ts` the marks: arrows for unusual days, N, R and D for news, results and dividends. From 1D up only. `TimeChart` has `marks` and `onPick`. The chosen day is state of the stock route.
- It never names a cause. A story from after the close belongs to the next trading day. The API sends five stories only, so for older days it says that there may have been news.
- The market is the main index of the same market. The sentence about it is there for unusual days only.
- There is no link to real news for a day on purpose: it wouldn't match simulated prices. Google News takes `after:` and `before:`, so add one with real data.

**Part 2, alerts: built and checked in the browser**
- Research, as above: TradingView checks on its servers. Zerodha Kite's alerts last 365 days, and stop when a split or similar changes the price.
- `lib/alerts` (rules and words), `features/alerts` on `/alerts`, “Set alert” in the quote header, Dexie table `alerts` (version 6), `tickwise-alerts` in localStorage (notifications on or off).
- Two kinds: a price, or a move from the previous close in a day. Each tells once and expires after a year. The form says how far a level is in usual moves and when the price was last there.
- **Without a backend:** `useAlertWatch()` runs once, in `AlertNotice` on every page. It checks live quotes, and candles since the alert was set: 5-minute ones, or hourly ones after about 60 trading days. The candle in which an alert was set doesn't count, so up to 5 minutes can be missed if Tickwise is closed right after. A reached alert is saved.
- Notifications of the computer are optional and only for a tab that is open but hidden. They don't work on Android.
- With real data, a split must move the level of an alert too.
- `Notice` and `CountBadge` in `ui-lib/common` are shared with the Thesis Tracker. `app-shell.tsx` places the notices.

**Part 3, market clock: built and checked in the browser**
- `lib/market/hours.ts` has the rules and `hours-words.ts` the words, `features/market/hours-panel.tsx` the popover that the clock opens. Hours only, no comparison of stocks. No competitor research was done for this part.
- For both markets: open or closed, how long until that changes, hours in the market's time and in the user's, an early close, the next holiday. The strip shows the user's own day from midnight to midnight, so in India the US session is in two parts.
- If the clocks change within two weeks, it says from when a market opens at another time for the user. An early close is left out if a holiday comes first.
- After the last holiday in `holidays.ts`, it says “Not published yet”. Muhurat trading isn't covered.

**Tests:** “Why did it move?” has a browser test, `/alerts` is in the phone widths, and the clock's rules have unit tests only.

## Modals for forms (2026-12-27)
Asked for by the user. Built on `feat/modals`; the details were left to Claude.
- **In a modal:** the thesis form (new and edit) and a new alert, on the stock page and on `/theses` and `/alerts`. The small forms, help texts, the clock and menus stay as they were, because a modal would hide the chart or list they belong to. Deleting has Undo, so it doesn't ask. The modal for alerts has Undo now too.
- **Parts:** `ui-lib/primitives/dialog.tsx` (Radix), `ui-lib/common/form-dialog.tsx` (`FormDialog` for the frame and focus, `DialogForm` for the scrolling form, its buttons and the question), `ui-lib/common/use-close-modal.ts`. Use these for the next form.
- **Each modal has an address:** `/stocks/NSE:TCS?form=thesis` or `form=alert`, `/alerts?stock=…`, `/theses?stock=…` (the form only if there is no thesis) and `/theses?edit=…`, which keeps the list behind it. The old `?stock=…&edit=true` still works.
- **Back closes it.** Links that open one set `state: { isModal: true }`, and closing then goes back in the history. After a shared link there is nothing to go back to, so the address is replaced.
- **“Close without saving?”** appears in the footer for every way out, through one `useBlocker`: Escape, Back, a click outside, a link in a “?”. It refuses the navigation at once and doesn't wait for the answer, because the address would be wrong until then. So “Discard” closes the modal and doesn't follow the link. For an alert, only a written note counts as a change.
- Saving closes the modal. The focus returns to what opened it, or to the page if that is gone. “Start a thesis” and “Your thesis” are both links for that reason.
- The label “Simulated data” stays above the dimmed page. New token: `overlay`.
- The page's scrollbar stays while a modal or dropdown is open (`theme.css`), as hiding it left an empty strip. Radix stops the wheel and touch, and `scroll-keys.ts` the keys, so the page behind doesn't scroll.
- The denser spacing of pages doesn't reach modals, as they are outside `main`, like popovers.
- Not tried on a real phone: the on-screen keyboard can cover the buttons until it is closed.

## More modals (2026-12-27)
Agreed with the user and built on `feat/more-modals`; the details were left to Claude.
- **Edit an alert:** the pencil on `AlertRow` opens the modal with the values filled in, also from “Already waiting” inside the modal for a new one, which it replaces. Address: `/alerts?edit=<id>`, `/watchlist?edit=<id>` or `/stocks/…?form=alert&edit=<id>`. Alerts are saved in one browser only, so elsewhere such a link says the alert isn't there.
- **What restarts it:** a new price or move does, as `createAlert()` then sets `from` and `createdAt` anew. A new note alone goes through `changeAlertNote()`, which touches nothing else. A reached or expired alert has a box “Wait for this again” for the same price or move, because saving a note shouldn't restart it unnoticed.
- The id of an alert holds its level, so a new level means a new id. `replaceAlert()` swaps both in one transaction. If the new level equals another alert, the form says that saving replaces that one.
- While editing, every change counts for “Close without saving?”, not only the note.
- **From the Watchlist:** a bell and a notebook in each row (`AlertIconButton`, `ThesisIconButton`), at `/watchlist?alert=…` and `?thesis=…`. The route passes them to `Watchlist` as `action`. With a thesis, the notebook leads to it on `/theses`, as on the stock page.
- On phones, both buttons share the line of the reason, so the columns keep their width. Checked from 320 to 1280 px, with scrollbars.

## Alerts from the Screener (2026-12-27)
Asked for by the user, merged as PR #40.
- A bell beside the star in each result, with the same modal over the results: `/screener?…&alert=…` and `&edit=…`. `AlertIconButton` now links to the page it is on and keeps the rest of the address, so the filters stay. Any other list can use it if its route reads `alert` and `edit`.
- No notebook for a thesis there: a thesis needs a closer look at the stock first, which its page offers.
- The filters stay outside a modal, because the list has to be visible while they change.

## Live on Vercel (2026-12-28)
- https://tickwise-plum.vercel.app, open to anyone with the link. Checked there: a stock link opens directly, the simulated data starts, and missing files are a 404.
- The `deploy` job in `ci.yml` runs on every merge to `main`, after the checks. An OIDC policy in the Vercel project, added by the user, lets only this repo's `main` deploy.
- **No long caching of `/assets`:** browsers ask again for every file on each visit. The user postponed a rule for it, so don't add one without asking.
- Hooks refuse commits on `main` and pushes to it, as GitHub protects branches of private repos only on a paid plan (PR #42).

## Phase 6, step 1: phone menu (2026-12-28)
- `src/app/phone-menu.tsx`: a bar at the bottom below 768 px, and the panel "More", which is the modal primitive placed at the bottom. Above that width the top menu stays, now with Learn.
- Both menus are in the page and CSS shows one, so nothing jumps while it loads. Both are called "Main", but only the visible one exists for screen readers.
- The open panel is an entry of its own in the history (`isMoreOpen`), so Back closes it and stays on the page. A link in it takes the place of that entry.
- **Popups have their own surface** (asked for by the user): the `floating` utility in `theme.css` also changes the lines, highlights and grey text inside. Use it for anything that opens over cards, as `--popover` was the same colour as `--card` before. Modals keep the colour of a card, because they dim the page.
- `--phone-menu` in `theme.css` is the height of the bar, and 0 on larger screens. Whatever sticks to the bottom of the screen has to add it, as the notices and the What-if result do.
- The clock moved to the first row and the theme switch into "More" on phones, so the header is 34 px shorter there.
- Not tried on a real phone, only at phone sizes in Chrome.

## Phase 6, step 2: types (2026-12-28)
- `instrumentSchema` in `lib/schemas/market-data.ts`: `stock`, `index`, `etf` or `trust`. A trust has a `kind`, `reit` or `invit`. ETFs and trusts have only a name, symbol and market so far. Add their own fields with their pages, in steps 4 and 6.
- **`/api/instruments?market=IN&type=stock` replaces `/api/stocks`** (agreed with the user). `type` can be left out or repeated. The app always asks for one type at a time (`instrumentsQuery`), so a type it doesn't know can't break a list.
- `stocksQuery` still gives stocks only, and everything that ranks or compares uses it.
- Indices moved from `markets.ts` to the fixtures. Their order counts: the first one stands for the market in "Why did it move?", and the first three are the tiles.
- Search is `InstrumentSearch`. It offers stocks only unless `types` says more, so a new type never shows up without a place to go. Only the search at the top has `types`, with stocks and indices, and shows labels.
- Search also finds "nifty50" and "sp500".

## Stock facts on Theses and Alerts (2026-12-28)
- Asked for by the user: `StockInfo` in `features/quote` shows the live price, today's change and the sector below each name. The routes pass it in as `stockInfo`. It is there for reached and expired alerts too.
- The lines below no longer repeat the price: a thesis says how far it moved since it was written, a waiting alert how far away it is.

## Phase 6, step 3: index pages (2026-12-28)
- `/indices/$index`, opened from the tiles on Markets and from search. Its parameter isn't called `symbol`, because the frame treats that one as a stock.
- `features/indices`: "What moved it today" in index points, and "Main companies" with their weights and how much of the index Tickwise covers. The logic is in `lib/market/index-moves.ts`.
- **`/api/index-companies?symbol=`** is a new address instead of a field on the index, so neither the previous frontend nor a backend without it breaks search or the tiles.
- **The simulator now works out an index from its companies**, plus one invented block for those not covered. Before, an index moved by itself and couldn't be explained. Index levels of the past changed with this, stock prices didn't.
- Who is in an index was looked up on 2026-12-28 and is in `src/mocks/fixtures/index-companies.json`: BSE replaced Wipro in the NIFTY 50 (September 2026), Alphabet replaced Verizon in the Dow (June 2026). The weights are rough. Indices change about twice a year, so check them again now and then.
- The chart is split: `price-chart.tsx` draws anything with a price, `stock-chart.tsx` adds buy zone, alerts and events, `index-chart.tsx` leaves out volume and currency. `needsVolume` in the indicator catalogue hides VWAP for an index.
- `QuoteHeader` takes a stock or an index as `instrument`.
- There is no Horizon Lens, as it is about how long to hold. The chart still uses the setup of the horizon chosen on a stock page, and changes it.

## Phase 6, step 4: ETF pages (2026-12-28)
- `/etfs/$etf`, opened from search only for now. Seven ETFs per market, two of them gold. `features/etfs` has "What's inside" and "What it costs you". Buy zone, signal receipt, risk and FOMO check are the ones of a stock, with a `noun` for their sentences.
- **`/api/etf?symbol=`** is a new address, and `etfSchema` is unchanged, so the previous frontend keeps working. If a fund holds neither companies nor gold, both fields are `null` and the page says so. That lets the backend add bond or silver funds first.
- **In the simulator, an ETF is what it follows, minus its fee.** Two ETFs of the same index move together, also within a day. NIFTY IT and Nasdaq-100 exist only there (`followedIndex` in the fixtures), as Tickwise has no page for them. Gold has a price series of its own.
- **Looked up on 2026-12-28**, in `src/mocks/fixtures/etfs.json`. From the fund house: SPY, DIA, GLD, GLDM and HDFCGOLD. From other sites, as the fund's page wasn't readable or wasn't checked: VOO, QQQ, ONEQ and the other Indian ones. Sites differ by 0.01 points on some Indian fees, and ITBEES (0.19%) had no date. Check them again now and then, with the weights.
- SBI's NIFTY 50 ETF is `SBINIFTY50` since 2026-10-30, before `SETFNIF50`. US funds on NYSE Arca use the prefix `NYSE`, as a new prefix would break the previous frontend.
- The fee is counted with the growth lost on it (`lib/valuation/fund-cost.ts`), beside a 1% fee. The amount is the one of the risk check. The growth starts at 8%, is the user's assumption and isn't saved.
- Left out: "Why did it move?" and events on the chart, as they are about companies, and the record of all stocks in the signal receipt. The buttons for watchlist, thesis and alert came in step 5a, Compare in 5c, news in 5d.
- Not simulated: dividends that US funds pay out, and how far a fund strays from its index.
- `ChangingPanel` and `MoneyField` in `ui-lib/common` are shared now. `use-zone.ts` draws the buy zone on both charts.

## Loading sign when the market changes (2026-12-28)
- Asked for by the user. Markets and Screener keep the old market until the new one has loaded, which took over a second without a sign of it. `ChangingPage` in `ui-lib/common` now fades the page and shows what is loading. The other pages have skeletons, or nothing to load.

## Phase 6, step 5a: ETFs and indices in the watchlist, alerts and theses (2026-12-28)
- The pages of ETFs and indices have the buttons of a stock page, and the modals behind them: `src/routes/-instrument-forms.tsx` for all three. An index has no thesis, and a link to one says why. Both charts draw a line for each alert that waits.
- **What is saved has a `type` now** (`SavedInstrument` in `lib/market/instruments.ts`). It is missing in everything saved before, which can only be a stock. So there is no new database version, and words, links and sizes don't have to wait for the lists.
- `coveredTypes` are the types with a page. `pageOf()` gives the address of a page, `formatValue()` a price or a level. `useInstrument()` and `useNames()` in `data/queries/instruments.ts` look something up in all of them. Add REITs and InvITs to `coveredTypes` in step 6, and TypeScript shows most of the places that need them.
- **Watchlist:** each type has its own table in a market, so sorting never ranks an index against stocks. The table of indices has no buy zone, but keeps the space on wide screens so that the columns line up. “Since you last looked” names four of each type at most. “How varied are these stocks?” is for stocks only.
- **Thesis on an ETF:** four conditions, all about the price, as a fund has no accounts. So “Rising price” is the only common reason. A limit on the yearly fee would fit a fund well, but needs the dates on which fees changed, which `/api/etf` doesn't have. Ideas that offer nothing are left out now, not greyed out.
- An alert on an index waits for a level, without a currency. Its modal and the one for a thesis show the symbol, live price, today's change and sector or type at the top (asked for by the user). Routes pass that in as `info`.
- The address still says `stock=` on `/alerts` and `/theses`, so that older links work.
- On phones, an ETF shows its ticker without the exchange, as the names of one fund house start alike.
- No change to the API. `docs/API.md` says that alerts need intraday candles of indices and ETFs too.

## Phase 6, step 5b: ETFs in the Screener (2026-12-28)
- A switch at the top, Stocks or ETFs. ETFs have the filters yearly fee, companies inside and largest company, the choice of what they hold (many sectors, one sector, gold), and all price filters. Four ideas to start from. The fee is always shown and sorts the list at first, the lowest on top.
- **`type=etf` is in the address for ETFs only,** and what they hold is in `holds`. An address without a type means stocks, so older links still work. The market now stays in the address without filters too, or switching the type in a link for the other market would have changed the market.
- **Saved screens:** `Screen` has a `type` and `groups` (sectors, or what an ETF holds). Those from before have `sectors` instead, and `readScreen()` turns them into the new form when they are read, so there is no new database version. A name is used once per market, as it is the key in the table. So the form refuses a name that the other type has, or it would replace that screen.
- Switching keeps the filters of the other type until the user leaves the page.
- **API, documented in `docs/API.md`:** `/api/year` takes `type=etf`, and without it still gives stocks only. The new `/api/etfs?market=` has the fee, what each fund follows and holds, its number of companies and the weight of the largest. It also has what 5c needs to list the ETFs of an index. The Python models for it weren't run, as Pydantic isn't installed here.
- In `lib/screener`, `kindsOf` says which filters a type has and `mainKind` which figure is always shown. For REITs and InvITs in step 6, add the type to `screenedTypes`, and TypeScript shows most of the places that need it.
- A fee is compared in full, as it is shown: SPY with 0.0945% doesn't pass “at most 0.09%”.
- The ideas found something in both markets on 2026-12-28 only. The ones for stocks were checked on six dates.
- Left out: size of the fund, how far it strays from its index and traded volume, as the data doesn't have them. “Compare these” came with 5c.

## Phase 6, step 5c: ETFs in Compare (2026-12-28)
- `/compare` takes up to five ETFs of one market. The first covered symbol sets market and type, and the page names what it leaves out (`sortSelection()` in `lib/market/comparison.ts`).
- **The address still says `stocks=` and `battle=`** for ETFs too, so older links work. `battle` is then the pair whose overlap is shown.
- ETFs have Performance, “Costs and contents” and “Overlap”. Battle, side by side and price against the sector are for stocks only. The amount is the one of the risk check, and the growth is fixed at 8% as an example.
- **Overlap** (`lib/market/etf-overlap.ts`): the smaller weight of each company in both, added up. It counts covered companies only, so the page says “At least …”, with the most it can be. SPY and QQQ are at least 36% the same and at most 86%, as few of their companies are covered. Funds of the same index, or two with gold, count as practically the same without a list.
- No “Include dividends” for ETFs, as there is no data on what they pay out.
- If all changes look the same when rounded, as for two funds of one index, the summary names no winner. That applies to stocks too.
- **Index pages** have “ETFs that follow it”, the lowest fee first, from `/api/etfs`.
- Links to it: the ETF page, the Screener, the watchlist (one link for each type) and the index page.
- `FigureTable` in `features/compare` is shared by stocks and ETFs. For REITs and InvITs in step 6, add the type to `comparedTypes`.
- `InstrumentSearch` takes a single type other than stocks now, with the right words.
- No new address in the API. `docs/API.md` says that `/api/etf` has to list every covered company, and that funds of the same index need the same `tracks.name`.

## Phase 6, step 5d: news on index and ETF pages (2026-12-28)
- “Index news” and “ETF news” at the end of the page, as on a stock page. `CompanyNews` is `InstrumentNews` now and takes a stock, an index or an ETF.
- **Five stories.** An index: three about itself and two about companies, out of its five largest covered ones. An ETF: two about the fund, one about its index and two about companies, or three about gold. A story names and links what it is about, unless that is the page itself or Tickwise has no page for it (NIFTY IT, Nasdaq-100, gold).
- **The move is always that of the page**, also for a story about a company. So it says “Index since” or “ETF since”, not “Price since”.
- Sample stories link to lessons that existed before. There is no lesson about ETFs, fees or gold yet, so no headline promises one. Add some to `simulator/news.ts` when step 7 adds the lessons.
- Real news: a Google News search for the index or fund, and for an ETF also one for what it follows. No filings.
- **The moving line** shows the stories of the page there too, as “Index news” or “ETF news” in the colour of “Stock news” (asked for by the user on 2026-12-28). All other pages keep “Market news”.
- **API:** the address and `NewsStory` are unchanged. `/api/news?symbol=` answers for indices and ETFs too, and `symbols` can hold them. It is in `docs/API.md`. The previous frontend ignores symbols that aren't stocks.
- For REITs and InvITs in step 6, add a case to `newsAboutAt()` and `realNewsLinks()`.

## Phase 6, step 6a: pages for REITs and InvITs (2026-12-28)
- Step 6 is split into four PRs, agreed with the user: 6a pages, 6b watchlist, alerts and theses, 6c Screener, 6d Compare (see `ROADMAP.md`).
- `/trusts/$trust`, opened from search, which also finds them by "REIT" or "InvIT". Five Indian REITs, three InvITs and eight US REITs. Bagmane REIT is left out, as it had made only two payouts since May 2026.
- `features/trusts`: the page of an ETF, with "What it pays you" and "What it owns" below the chart and its readings. They were above it at first, but the user wants the chart first (2026-12-29), as on every other page. The logic is in `lib/valuation/payouts.ts`.
- **The yield is shown twice, with and without the investor's own money** (return of capital). This matters: 86% of Embassy's payout for July to September 2026 was repayment of debt. The page says that this isn't a warning by itself, as the cash often comes from rent.
- **When the split is known differs:** Indian trusts publish it with each payout, US ones in January for the year before. So `parts` can be `null`, and a US page shows the split of the last known year and "Not known yet" for the others.
- **`/api/trust?symbol=`** is a new address, documented in `docs/API.md`. `trustSchema` and `/api/dividends` are unchanged. The Python models weren't run.
- **Looked up on 2026-12-28**, in `src/mocks/fixtures/trusts.json`. Splits for July to September 2026 from the trust's own document or filing: Embassy, Mindspace, Brookfield, Nexus and PowerGrid. From search summaries: IndiGrid, IRB, and Knowledge Realty (April to June 2026, from a data site). US splits are for 2025, from summaries of the companies' releases or 10-Ks. Occupancy is measured differently by each: by value for Embassy, with new buildings for Mindspace, malls only for Nexus and Simon, an average for Public Storage. Descriptions are partly from memory. Check all of it again now and then.
- Payout amounts are simulated, from a rough yield. Payouts of Indian trusts start after their listing, but prices go back to 2016 for all. The price doesn't fall on an ex-date, as with stocks.
- `trust` is in `coveredTypes` now, so the watchlist, alerts and names know the type. The Screener came with 6c. Compare came with 6d.
- `FundChartPanel` was `EtfChartPanel` and serves both. The noun in sentences is REIT or InvIT, and US REITs have shares, Indian ones units.
- Real news: a Google News search, and SEC filings for US REITs. There is no link to NSE's filings of Indian trusts, as NSE refuses automated visits and it couldn't be checked that its page lists them. Try `companies-listing/corporate-filings-announcements` by hand.
- The skeletons of both trust panels follow the level, with heights measured over all 16 trusts at 360, 768, 1024 and 1280 px. They fit the median, as phones differ by up to 400 px between trusts (number of parts and payouts).

## Phase 6, step 6b: REITs and InvITs in the watchlist, alerts and theses (2026-12-29)
- 6a is merged (PR #57). Trust pages have the star, thesis and alert buttons and their modals now. The watchlist has a table "REITs and InvITs", and the search boxes on Alerts and Theses find them.
- **New condition "The yearly payout isn't cut"**, with the common reason "Regular payouts". At every ex-date it compares the payouts of the last twelve months with the twelve before (`payoutChange` in `lib/valuation/payouts.ts`). So it notices a cut within a quarter, and works for monthly payers.
- **A payout that never comes counts as a cut**, once it is 35 days late (`payoutCheckDays`). Otherwise a trust that stops paying would never break the condition, as nothing new arrives to check.
- It has no limit to choose, so a fall of 0.1% breaks it. Payouts of Indian trusts vary by nature, so the form shows how often it held at the last 20 payouts. If users find it too strict, give it a limit.
- It needs two years of payouts, so Knowledge Realty doesn't offer it yet.
- Trusts have no conditions about accounts, as depreciation makes their profit misleading.
- "How it works" said that a trust page starts with the payouts, which was wrong after the chart moved to the top. Corrected here.
- No change to the API. `docs/API.md` says that a payout has to be in `/api/trust` from its ex-date on.
- The user decided against a panel "Is it sound?" on trust pages (debt, price against NAV or FFO, whether the payouts are affordable) on 2026-12-29, so don't suggest it again.

## Phase 6, step 6c: REITs and InvITs in the Screener (2026-12-29)
- 6b is merged (PR #58). The switch at the top has a third type, REITs and InvITs. Filters: payout yield, yield without own money, own money in payouts, what it mostly owns, and all price filters. Four ideas to start from.
- **The yield and the part of own money are always both shown**, whatever the filters are, as a yield alone misleads: Embassy pays 6.3%, but only 0.8% without own money. `mainKinds` replaces `mainKind` for this. The first one sorts the list.
- “Yield without own money” wasn't in the plan. Without it, two filters together couldn't ask for a high yield that is earned.
- **`/api/trusts?market=`** is a new address, documented in `docs/API.md`. It sends the payouts since 1 January of the year before last, not finished yields. So `lib/valuation/payouts.ts` works them out at the live price, as on the page of a trust, and the two can't disagree. `/api/year` takes `type=trust`. The Python models weren't run.
- **Figures that can't be known are `null`,** shown as “Not known”, and don't pass a filter: the yield with less than a full year of payouts (Knowledge Realty until August 2026) or a missed one, and the part of own money if no split is known or nothing was paid in the past year. US REITs use the split of the latest known year, as on their page.
- A trust without a year of prices stays in the list with its payouts, unlike a stock or an ETF, which is left out.
- Sentences say “trusts” for India and “REITs” for the US, from `nounOf()`. In the address, what they own is in `owns`.
- The switch now remembers the filters of all three types. A chosen kind that the other market doesn't have stays in the menu, so that it can be taken back.
- “Compare these” is hidden for trusts until 6d: add `trust` to `comparedTypes`, and it shows up. (Done in 6d.)
- The ideas found something in both markets on six dates from June 2026 to February 2027.

## Phase 6, step 6d: REITs and InvITs in Compare (2026-12-29)
- 6c is merged (PR #59). **Its CI run on `main` failed, so 6c went live only with 6d (PR #60).** The cause was a test, not the app: `check()` wants a checkbox to change at once, but this one follows the address, which changes a moment later. **For a checkbox whose state is in the address, use `click()` and then `toBeChecked()`.** Fixed in 6d, here and for “Include dividends”.
- `/compare` takes up to five trusts of one market, REITs and InvITs together. The kind is beside every name or ticker, except in the chart's own labels. The address still says `stocks=`.
- **Payouts are included from the start,** unlike dividends, as trusts pay out most of what they earn. The change in price alone is below each figure. `dividends` in the address can now be `false` too, and is left out for what is usual for the type.
- **Payouts panel** (`trust-payouts.tsx`): a bar with earned and own money for each trust, then yields, the number of payouts and every kind of payout. If REITs and InvITs are mixed, it says why InvITs often yield more.
- **What isn't known is said:** “Not a full year” instead of a yield, “Not known” without a split, and the split of an earlier year with that year. If a trust began to pay after the start of the range, a note says so (`lateStart`).
- `payoutFigures()` in `lib/valuation/payouts.ts` is shared with the Screener, so the two can't disagree. The words for payouts moved from `features/trusts` to `lib/valuation/payout-words.ts`.
- Performance uses `/api/trust` for each one, as `/api/trusts` goes back only two to three years. No change to the API itself, only notes in `docs/API.md`.
- Links to it: the trust page, the Screener and the watchlist. Suggestions are trusts that own the same, or else any others of the market.

## Phase 6, step 7: ways to invest (2026-12-29)
- **“Ways to invest” on Markets** (`features/overview/ways-to-invest.tsx`): one company, many companies at once, gold, and buildings (in India also roads). Each links to its list in the Screener and to its lesson. It is below Day Story, after “Unusual today”, as that line refers to the lists of movers above it.
- **No returns or prices there, on purpose:** side by side, they would rank the types against each other. It shows only how many there are and the lowest fee (`lib/market/ways.ts`). A way that a market doesn't have is left out.
- Below the cards is a link to the main index, whose page has the companies and the ETFs.
- **Learn has a lesson 6, “Ways to invest: ETFs, gold and property”,** with six topics. The later lessons moved up by one number, and their addresses didn't change.
- **Glossary:** almost all terms of Phase 6 were there already, but none led to a lesson of its own. They do now, in a group “ETFs, REITs and InvITs”. New ones: unit, following an index, gold ETF and fund house. InvIT was missing in the list of abbreviations.
- Sample stories about ETFs, gold and trusts now link to the new topics too. That changed which stories appear on which day.
- “Done when” of Phase 6 has a browser test at phone size, from Markets to an index, one of its companies and the comparison of its two ETFs. `compare.spec.ts` has the part from the index on at desktop size.
- The overview PDF doesn't have Phase 6 yet.

## Phase 7: Pro only (2026-12-29)
- There is no choice between Beginner and Pro any more. Everyone sees what Pro showed. A `level` saved in a browser is ignored and goes away with the next change of theme or market.
- **Explanations belong in a `HelpTip`, the glossary or Learn**, and not in a second version of a section. The tips and terms listed in the roadmap replace what was needed to read a figure. New terms: growth before the fee, years profit rose, past month, past year, and fall from its high.
- The help texts of the Screener's filters stay, as the menu to add one shows them. Those of the thesis conditions are gone.
- Removed as nothing else used it: `gainToRecover()`, the ROE beside the sector in `valueAgainstSector()`, `isKnown` of a battle round, and the note of `SliderField`.
- On phones, "More" has a row "Theme" where both switches were.
- **Compared with the build before, in Pro:** 14 pages at 1280 and 375 px, in both themes, are exactly as tall as before and differ only in the new tips.
- Several skeletons were already too low in Pro, mostly on phones, and now fit: the readings, the price against the sector, the costs of an ETF, What-if, both reality checks and Time Machine. Similar companies and the signal receipt still differ from stock to stock, as they depend on the result.

## Data and methods: closed sections (2026-12-29)
- People come to this page to look up one method, so all sections start closed except "The data is simulated", which can't be closed. They use the browser's own `<details>`, with no new dependency: `ClosedInfoSection` in `ui-lib/common/info-page.tsx`. `InfoSection` and the other pages didn't change.
- **Each section has an id, and a link to it opens it**, such as `/data-and-methods#buy-zones`. Keep the ids, as links may use them. The glossary's link to the indicator settings does.
- Text search in the page (Ctrl+F) opens a closed section in current browsers. According to MDN's data: Chrome and Edge from 97, Firefox from 148, and Safari from 26.2, which doesn't scroll to the match correctly.
- **Nowhere else, decided with the user:** not on Learn, Glossary, How it works, the stock page or forms.

## Search suggestions (2026-12-29)
- An empty search box lists the top few instruments of the selected market, wherever `InstrumentSearch` is used. A heading above each type says what "top" means: **companies by market value, the main indices in the API's order, and ETFs, REITs and InvITs by the money traded** in the session, as the data doesn't have the size of a fund. In the simulated data, volumes are made up, so the order of the funds isn't the real one.
- At most 8 rows and 5 of one type. With several types, they take turns. The rules are in `lib/market/suggestions.ts`.
- `rankedQuery` in `data/queries/suggestions.ts` asks for the quotes of a type once, or takes them from the cache. It keeps its own order for 5 minutes, **so live quotes never move a row while someone is choosing**. No change to the API.
- **Nothing is highlighted until an arrow key or the pointer does it**, so Enter on an empty box does nothing. With text, Enter still takes the best match.

## Link previews (2026-12-29)
- Apps such as WhatsApp don't run JavaScript, so the build writes a copy of `index.html` for each page and instrument to `dist/previews`, with its own title, description and picture (`build/link-previews.ts`). The rewrites in `vercel.json` send each address to its copy.
- **After adding or removing a stock, fund or page, change `vercel.json` too.** `tests/link-previews.test.ts` fails otherwise. An address that isn't listed gets `index.html` with a general preview, so it still opens.
- The texts are in `lib/page-texts.ts`, which also fills the tab's title and the description. The app removes the tags of the preview when it starts (`main.tsx`), as each route sets its own.
- **No prices**, as apps keep a preview for days. While the data is simulated, the description says so.
- **No `og:url` on purpose:** some apps would open it instead of the shared link, and lose the stocks of a comparison. Compare and the Screener have a general preview, as naming what is in the address after the "?" needs a server.
- The picture is `public/share.jpg`, with the logo large and in the middle. **WhatsApp on Windows:** the user sees no logo for our links, but does see GitHub's picture. Moving the logo to the middle (PR #67) didn't help. Next try, not confirmed: match GitHub with a JPEG, `data-preview` last in the tags, `twitter:image`, a PNG favicon and a real `robots.txt`. Its source is `docs/share-image.html`, and `node build/share-image.ts` takes it again. It also makes `public/apple-touch-icon.png` from the favicon: the user's share menu showed no logo, as phones can't use the SVG. **Its address is fixed in `build/link-previews.ts`, so change it there if the site moves.**
- With a backend, the build needs the list of instruments from there instead of the fixtures.

## Share button (2026-12-29)
- `ui-lib/common/share-button.tsx`, on stock, index, ETF and trust pages, Compare (instead of "Copy link"), the Screener once it has filters, and each lesson of Learn. **Agreed with the user:** not on the Watchlist, Alerts, Theses and Time Machine, whose data is only in the user's browser, nor on Markets, About and the legal pages.
- With a touch screen it opens the share menu, and copies the link if that is blocked. Elsewhere it copies the link. The Screener's link always names the market, as the reader may have chosen the other one.
- "Link copied" is in a bubble, because a button that grows pushed others to a new line. Screen readers get it from a status beside the button.
- **Five buttons were too many for the user.** On the pages of instruments, Share is only an icon beside the name, as the user asked. On stock, ETF and trust pages, Compare and the thesis are behind "⋯" (`ui-lib/common/more-menu.tsx`). The alert stays outside, as it shows how many are waiting. Index pages have two buttons and no menu.
- A link in the menu closes it and gives the focus to "⋯" first, so that a modal gives it back there.
- `QuoteHeaderSkeleton` has one placeholder for each button, with its width, so it wraps in the same places. **Change the widths there when a button's text changes.**

## Next steps
1. The user creates the backend's repo and Vercel project, and builds it from `docs/API.md`, which has every address, the live stream, the types as Python models and what is still open. It can start on simulated data, with the data source as a part that can be replaced. **Update `docs/API.md` with every change to `lib/schemas` or `data/api`.**
2. **Link previews** (PR #65) are live, and the addresses tried there give the right title and picture. Still to do: once the picture with the logo in the middle is live, the user checks it in WhatsApp on Windows, with a link not shared before. If there is no picture at all, cropping isn't the cause.
3. **Share button** (PR #66) is merged. Still to do: try the share menu on a real phone, as only a stand-in for it was tested.
4. Decide the market data provider with the user, before showing real prices.
5. **Check by hand:** the Google News and SEC links on a stock page, and the Google News links on index, ETF and trust pages. (The user confirmed on 2026-12-27 that a real alert notification appears.) Both sites refuse automated visits. The NSE one answered with status 200.
6. **Real news, for the backend:** it needs a server and a licence to display headlines. Research so far: Finnhub's free plan is for personal use, Marketaux's allows 100 requests a day with 3 articles each, and GDELT is said to allow commercial use with credit. Check their own terms, and whether they cover Indian stocks, before choosing one. Update the texts about sample stories then (About, Data and methods).

## Where data lives
- **React Query, in memory:** stocks, quotes, candles, fundamentals, dividends and signal records (`src/data/queries`). Live quotes are written into its cache. There are no mutations, as the API is read-only until there is a backend.
- **Dexie (IndexedDB `tickwise`):** `watchlist`, `layouts`, `calls` (Time Machine), `theses`, `alerts` and `screens`.
- **Zustand (localStorage):** `tickwise-preferences`, `tickwise-chart`, `tickwise-risk`, `tickwise-what-if`, `tickwise-practice`, `tickwise-drawing` (colour only), `tickwise-alerts` and `tickwise-visits`.
- Browser storage is separate per port, so a watchlist saved on port 3000 isn't there on 3001. The same goes for the live site if its address changes.

## Open items
- Drawings on stock pages aren't saved. The user decided against it on 2026-12-27, so don't ask again.
- With real data, the last quote of a day can be from before the close. The day's candle would then only count as finished after the next quote. Let the backend send the time, or use the clock after the close.
- nvm reports its malware definitions as "missing or invalid"; try `nvm doctor`.
- Check India's 2026 and 2027 holidays in `holidays.ts` against NSE's circulars, and add India 2028 in December 2027.
- `docs/Tickwise-Project-Overview.pdf` was updated on 2026-12-27, after Phase 5. Its script is outside the repo, so rebuild it there after big changes to features, stack or roadmap.
- Not tried in a browser: a dropped live connection and a blocked service worker. Automated tests cover reconnecting only.
- The user can still swap stocks in `src/mocks/fixtures/in.json` and `us.json`.
- Adjustable indicator settings (EMA 30 instead of EMA 20, for example) aren't planned in any step. The user knows they are fixed for now.
- The mood score formula and the rough share counts were pointed out to the user, who hasn't commented on them.
- Nothing stops a PR from merging while its checks fail. That needs GitHub Pro, or a public repo.

## Working in this environment
- Simulated prices can stand still for a minute or more, as real ones do. A browser test that waits for a price to move needs a fixed time (`page.clock.install`) at which it does. Changing the simulator's prices can make that time unsuitable.
- **This PC goes to sleep during long commands.** On 2026-12-28 that failed four browser tests in a full run, all at once, with timeouts and `ERR_NETWORK_IO_SUSPENDED`. When tests that ran at the same time fail together, look for events 506 and 507 (Kernel-Power) in Windows' system log first. Keep the PC awake during a full run, for example with `SetThreadExecutionState` in the PowerShell process that starts it.
- GitHub's machines differ in speed by about half. Browser tests failed there three times because a section took over 5 seconds, so the limits are longer on CI (`playwright.config.ts`). No retries, on purpose.
- For browser checks beside the user's server, run `pnpm dev --bypass-lock` and use the port it prints. Without the flag, Vite refuses a second dev server for the same project. Don't stop the user's.
- The Playwright browser window is visible, so the user may move or click in it during a check. If something changes by itself, log input events before looking for a bug.
- To try UI in the browser, use a temporary route and delete it afterwards. The dev server regenerates `src/routeTree.gen.ts`.
- nvm's firewall blocks some packages by bare name. Check the exact version against the OSV advisory database, then ask the user before installing it. `nvm firewall allow` doesn't work in this build of nvm.
- Windows Smart App Control blocks unsigned binaries. Prefer tools written in plain JavaScript.

## Working agreements
- Merge a PR only when the user says so.
- After each completed step, show a progress table for the phase.
- One branch + PR per step; never commit straight to `main`.
- Small, meaningful commits. Never a whole step in one.
- Explain trade-offs and only adopt outside ideas that fit Tickwise. Don't copy patterns just because another project uses them.
- Signals are always framed as historical statistics with disclaimers, never advice.
