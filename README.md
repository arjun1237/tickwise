# Tickwise

A market analysis web app for **Indian (NSE/BSE) and US stocks**: live charts, technical and fundamental analysis, comparisons, and backtested buy signals for day, month and year horizons.

> Status: early build. The first phase is a **UI-only** build that runs on simulated data, with no backend.

## Signature features

- **Horizon Lens:** one Day / Month / Year toggle reshapes the whole stock page for how long you plan to hold.
- **Buy Zones + Signal Receipts:** buy ranges instead of single prices, each with its backtested track record on that stock.
- **Time Machine:** practise calls on historical charts with the future hidden.
- **Thesis Tracker:** write why you bought, and get alerted when that reason breaks.
- **Screener:** filter one market by company figures and price, see which filter leaves nothing over, and which stocks joined or left since you last looked.

## Stack (Phase 1)

Vite · React · TypeScript · TanStack Router / Query · Tailwind CSS v4 · shadcn/ui · Lightweight Charts · ECharts · Zustand · Dexie · MSW · Zod · Vitest · Playwright

See [.planning/PROJECT.md](.planning/PROJECT.md) for the full plan and decisions.

## Run locally

Needs Node 22.12+ and pnpm 12.

```
pnpm install
pnpm dev
```

The app opens on http://localhost:3000, or the next free port if that one is taken. `pnpm typecheck` checks types and `pnpm build` makes a production build. `pnpm test` runs the unit tests, and `pnpm test:e2e` the browser tests, which need Google Chrome.

## Simulated data

The app answers its own API requests in the browser: real company names, invented prices. To try slow or failing requests, use `simulation` in the browser console. Settings survive a reload.

```js
simulation.set({ delay: [3000, 5000] }) // Slow responses, in milliseconds
simulation.set({ failureRate: 1, only: 'quotes' }) // Fail one endpoint: instruments, quotes, candles, fundamentals, dividends, ratios, news, day, year, indexCompanies, etf, etfs, trust or trusts
simulation.set({ clock: 'replay' }) // Keep prices moving while the markets are closed
simulation.reset()
```

Set `VITE_DATA_SOURCE` to anything but `simulated` to use a real API.

## Disclaimer

Signals are historical statistics, not investment advice.
