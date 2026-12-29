# Tickwise: Project

## Vision
A market analysis web app for India and US stocks that combines technical and fundamental analysis in one place, gives evidence-backed buy signals for day, month and year horizons, and works for both beginners and experienced traders. Everyone sees the same pages, and a "?" explains the terms.

## Scope
- **Markets:** India (NSE/BSE) and US, switchable in the UI.
- **Platform:** web only for now.
- **Phase 1:** UI only, on simulated data. No backend or data layer, and no feature may depend on one.
- **Data budget:** ₹0 now. Estimated ~₹50k–70k/month at launch (delayed data for free users, real-time for paid), to be confirmed with vendor quotes.

## Features
**Core:** stock page (live chart, indicators, timeframes, fundamentals), market overview, screener, watchlists, alerts UI, search, multi-stock comparison.

**Signature:**
1. Horizon Lens (Day / Month / Year)
2. Buy Zones + Signal Receipts
3. Time Machine (practice mode)
4. Thesis Tracker

**Supporting:** plain-language indicators, market mood meter, comparison battle mode, "why is it moving" chart markers, what-if valuation, risk reality check, FOMO check, dual market clock.

## Stack (Phase 1)
| Area | Choice |
|---|---|
| Build / framework | Vite + React + TypeScript, pnpm, single app (no monorepo) |
| Routing | TanStack Router (file-based, `src/routes`) |
| Styling | Tailwind CSS v4 + shadcn/ui (Radix) |
| Charts | Lightweight Charts v5 (price), ECharts (heatmaps, fundamentals), plain SVG (factor radar) |
| Data | TanStack Query, MSW (fake API), seeded price simulator, JSON fixtures |
| Schemas | Zod (`lib/schemas`, doubles as the future API contract) |
| State / storage | Zustand, Dexie (IndexedDB) |
| Tables | Plain HTML tables for now. TanStack Virtual once a market has several hundred stocks |
| Heavy compute | On the main thread; Web Workers only if a measurement asks for them |
| Lint / format | ESLint (with `eslint-plugin-boundaries`) + Prettier |
| Tests | Vitest for logic; Playwright smoke tests for the main journeys |
| Hosting | Vercel: static for now, later also the backend |

**Not used (decided):** Next.js, Material UI, Testing Library, Storybook, the Motion library, Nx/Turborepo.

## Folder structure
```
src/
  app/        providers, router, layout
  routes/     thin route files
  features/   one folder per product feature, public API via index.ts
  ui-lib/     primitives (shadcn), charts, common – no stock knowledge
  data/       api (client, endpoints), queries, realtime, storage
  stores/     Zustand
  lib/        indicators, signals, valuation, market, format, schemas – pure TS, no React
  workers/    backtest, scan
  mocks/      MSW handlers, simulator, fixtures/{in,us}
  styles/     theme.css – design tokens, single source for UI and charts
```
Import direction: `routes → features → ui-lib / data / stores → lib`.

## Design
- **Look:** "Calm Pro", with dark as the default theme and light via a toggle. Pages are compact, the top bar and modals a little roomier.
- **Type:** Inter (UI), JetBrains Mono (prices).
- **Up/down colours:** green/red, always with a sign, arrow or label so colour is never the only cue.
- **Mockups:** dark and light stock page on the Tickwise design canvas (both approved).

## Constraints
- Signals are shown as backtested historical probabilities with disclaimers, never as personal advice, until a SEBI/SEC registration path is decided.
- Never put secrets in `VITE_` environment variables; they are bundled into the browser.
- Free market-data APIs are for development only; public display needs licensed data.

## Decisions log
| Decision | Why |
|---|---|
| Vite over Next.js | Phase 1 is fully client-side; SSR adds friction with charts and MSW |
| Tailwind + shadcn over MUI | Distinct look, no CSS-in-JS runtime cost on live ticks, components we own |
| Single app over monorepo | One app, and the Python backend can't import TS packages anyway |
| Kept `routes/` (not `pages/`) | Files define layouts, params and search validation, not just pages; router convention |
| `components/` → `ui-lib/`, `contracts/` → `schemas/` | Clearer names |
| No Testing Library or Storybook | Risk sits in pure logic (Vitest); building in the running app is faster for us |
| No Motion library or `motion/`/`a11y/` folders | Price flashes are cheaper in CSS; announcements are handled by Sonner and Radix |
| Design tokens in `theme.css` | Chart libraries need JS colour values that must match the Tailwind UI exactly |
| TypeScript 6.0 over 7 (for now) | `typescript-eslint`, needed for the import-boundary rules, does not support 7 yet |
| shadcn on Radix, not Base UI | Matches the agreed stack; shadcn now defaults to Base UI, so it is set explicitly |
| Exact versions for TanStack Router | Its npm packages were compromised in May 2026; upgrades should be deliberate |
| Checks at commit, push and PR | Commit stays fast (staged files only); typecheck needs the whole project, so it runs at push; CI catches skipped hooks |
| husky + lint-staged over lefthook | Plain JavaScript; Windows Smart App Control blocks lefthook's unsigned binary |
| Skeleton per data section, `loading` prop only for buttons, tables and stat tiles | With Suspense, components only render once their data exists, so they need no empty-data handling |
| Real company names with simulated prices | Realistic search; a permanent "Simulated data" label stops prices being mistaken for real ones. Replaces the earlier fictional-companies rule |
| Simulated prices depend only on the stock and the time | Quotes, candles and live ticks always agree, and history survives a reload without storing anything |
| Playwright in the installed Chrome only | No browser to download here or on CI. Other browsers can be added if a bug calls for it |
| No Web Worker for backtests | Testing one stock takes about 9 ms at most |
| No Web Worker or new endpoint for the screener | The figures of 30 stocks take about 10 ms (54 ms on a processor 6 times slower), and `/api/year` already has enough closes |
| No TanStack Table or Virtual yet | 30 short rows per market render at once, and sorting them is one function |
| One buy setup for all horizons, same settings for every stock | Easier to learn, and settings fitted to one stock flatter its past |
| Signals are compared with buying at any time | A win rate alone can hide that a signal adds nothing |
| Green/red price colours only | The user dropped the blue/orange option; signs and labels carry the meaning without colour |
| What-if valuation counts profits and dividends, not free cash flow | The data has no cash flow, and inventing it would hide that. Dividends and profits also work for banks |
| It starts at the growth that the price counts on | Any other start would be Tickwise's own opinion of what a stock is worth |
| The live stream sends whole quotes, not just prices | A new session or a reconnect needs no special handling in the UI |
| Vercel over Netlify (2026-12-27) | It runs the planned Python/FastAPI backend and has a Mumbai region. No Python support was found for Netlify's functions, and Mumbai isn't among its self-serve regions |
| Backend in its own repo and its own Vercel project (2026-12-28) | The user's decision, and the user creates both. This repo stays frontend only. Each side can be released, rolled back or moved to another host without the other. The backend publishes its API description (OpenAPI), and this repo checks `lib/schemas` against it. API changes must keep working with the previous frontend, as the two do not go live at the same moment |
| GitHub Actions deploys to Vercel, not Vercel's own Git connection (2026-12-28) | The user wants every merge to `main` to go live. This way it happens only after all checks pass. The sign-in uses a short-lived token (OIDC), so no Vercel secret is stored in GitHub. PRs get no preview links |
| Vercel's free Hobby plan first, Pro ($20/month plus usage) before any commercial use | Vercel's terms limit Hobby to personal or non-commercial use |
| Comparisons stay within one market, and no Cross-Border Twins | The user doesn't want Indian stocks compared with US ones. Currencies, usual ratios and interest rates differ, so it isn't a fair comparison |
| New types go into the pages that exist, not into new menu items (2026-12-28) | The menu has seven items already. TradingView's markets page lists nine asset types and is very long, which doesn't suit beginners |
| One address for all instruments, with a filter for the type (2026-12-28) | A new type needs no new address, and a list never has to be filtered in the browser. The app asks only for types it knows, so the backend can add one first |
| A bar at the bottom on phones, not a burger icon | The main pages stay in sight and within reach of the thumb. "More" says what it does, an icon doesn't |
| Weights of an index have their own address, not a field on the index (2026-12-28) | A page that needs them can fail alone. Search and the tiles keep working with a backend that doesn't have them yet |
| A simulated index is worked out from its companies (2026-12-28) | Otherwise "what moved the index" would be made up, and its parts wouldn't add up |
| Real fees and fund houses for ETFs, with the date they were looked up (2026-12-28) | An invented fee beside a real fund could mislead, and the fee is what the page is about |
| One request for the figures of all ETFs, `/api/etfs` (2026-12-28) | The Screener would need one request for each fund otherwise, and a real market has hundreds. `/api/etf` stays for the page, with every company inside |
| One table for each type in the watchlist (2026-12-28) | Types never mix in a ranking, and sorting a list is one. An index moves less than most stocks and has no buy zone |
| One version of every page, no choice between Beginner and Pro (2026-12-29) | The user's decision: everyone gets Pro. Terms are explained where they appear, in the glossary and on Learn |
