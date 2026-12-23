# Tickwise

A market analysis web app for **Indian (NSE/BSE) and US stocks**: live charts, technical and fundamental analysis, comparisons, and backtested buy signals for day, month and year horizons.

> Status: early build. The first phase is a **UI-only** build that runs on simulated data, with no backend.

## Signature features

- **Horizon Lens:** one Day / Month / Year toggle reshapes the whole stock page for how long you plan to hold.
- **Buy Zones + Signal Receipts:** buy ranges instead of single prices, each with its backtested track record on that stock.
- **Cross-Border Twins:** compare matched Indian and US companies, with currency-adjusted returns.
- **Time Machine:** practise calls on historical charts with the future hidden.
- **Thesis Tracker:** write why you bought, and get alerted when that reason breaks.

## Stack (Phase 1)

Vite · React · TypeScript · TanStack Router / Query / Table · Tailwind CSS v4 · shadcn/ui · Lightweight Charts · ECharts · Zustand · Dexie · MSW · Zod · Vitest

See [.planning/PROJECT.md](.planning/PROJECT.md) for the full plan and decisions.

## Run locally

Needs Node 22.12+ and pnpm 12.

```
pnpm install
pnpm dev
```

The app opens on http://localhost:3000. `pnpm typecheck` checks types and `pnpm build` makes a production build.

## Disclaimer

Signals are historical statistics, not investment advice.
