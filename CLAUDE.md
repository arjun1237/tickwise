# Tickwise

India and US stock analysis web app. UI only for now, on simulated data. Start with `.planning/STATE.md`, then `PROJECT.md` (decisions) and `ROADMAP.md` (steps) in the same folder.

## Commands
| Command | Does |
|---|---|
| `pnpm dev` | Dev server on http://localhost:3000, or the next free port |
| `pnpm dev --bypass-lock` | A second dev server beside a running one, on the next free port |
| `pnpm lint` / `pnpm format` | ESLint / Prettier |
| `pnpm typecheck` | TypeScript, whole project |
| `pnpm test` | Vitest |
| `pnpm test:e2e` | Browser smoke tests in the installed Chrome, on a fresh production build (port 4173) |
| `pnpm build` | Typecheck and production build |
| `pnpm exec shadcn add <name>` | Add a primitive (`npx shadcn` fails in this repo) |

Checks run by themselves: Prettier and ESLint on staged files at commit, typecheck and tests at push, everything plus the build and the browser tests on each PR. A merge to `main` goes live on Vercel after the same checks pass there. The hooks also refuse commits on `main` and pushes to it. Don't skip them with `--no-verify`.

## Workflow
- One branch and PR per roadmap step. Never commit to `main`.
- Update `.planning/STATE.md` when a step is done.
- Add a dependency or pattern only with a reason specific to Tickwise.

## Import rules
`routes → features → ui-lib / data / stores → lib`, enforced by ESLint (`layers` in `eslint.config.js`).
- `src/lib` is pure TypeScript with no React.
- `src/ui-lib` knows nothing about stocks.
- Features don't import each other. Combine them in a route.
- Import a feature only through its `index.ts`.
- Use the `@/` alias across folders and relative paths inside a feature.

## Styling
- Colours come from tokens in `src/styles/theme.css`. Raw colours (`#fff`, `rgb()`, `bg-red-500`, `text-white`) fail lint. New tokens need a value in both `:root` and `.dark`, written as hex.
- Charts get colours from `useChartColors()` in `ui-lib/charts`.
- Price moves use `text-up` and `text-down`. `destructive` is for errors and deleting, not for price moves.
- Never show up or down by colour alone. Add a sign, arrow or label.
- Format prices, percentages and large numbers with `lib/format/numbers`, never by hand.
- Prices use `font-mono`. Digits are tabular everywhere by default.

## Loading and errors
- A section that fetches data uses `useSuspenseQuery` and has its own skeleton beside it in the feature folder: `QuoteHeader` and `QuoteHeaderSkeleton`. Build skeletons from `ui-lib/primitives/skeleton`.
- Each section gets its own `Suspense` and error boundary, so a slow or failed section doesn't affect the others. The error state has a retry button.
- A skeleton is the same size as the real content.
- Skeletons are for the first load only. During refetches, live ticks and symbol or timeframe changes, keep the old data visible (`startTransition` or `useDeferredValue`).
- Buttons, tables and stat tiles take a `loading` prop instead. Purely visual components have no loading state.

## Code splitting
- Routes split automatically.
- Lazy-load heavy parts (ECharts, Lightweight Charts) and import only the ECharts modules in use.
- Don't export a heavy component from a feature's `index.ts` next to light ones. Export a lazy wrapper.
- Load MSW and fixtures with a dynamic import, only when simulated data is on.

## Tests
- Vitest covers pure logic in `src/lib` and the lint rules in `tests/`. Put tests beside the code as `*.test.ts`.
- Playwright covers the main journeys in `tests/e2e/*.spec.ts`. Import `test` from `./app.ts`, which also fails on console errors. Add one only for a new main journey, not for every component.
- No component tests. Check other UI in the running app.

## Product rules
- Signals are historical statistics with a disclaimer, never advice.
- Explain finance terms and abbreviations with a `HelpTip` beside them. The text goes in `src/lib/glossary.ts`, which also fills the glossary page.
- Use real company names with simulated numbers, and always show the "Simulated data" label with them.
- `VITE_` variables ship to the browser. Never put secrets in them.
