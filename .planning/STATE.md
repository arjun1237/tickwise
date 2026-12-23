# Tickwise: Current state

**Last updated:** 2026-12-23
**Read first in a new session:** this file, then `PROJECT.md` (decisions) and `ROADMAP.md` (detailed phase steps).

## Where we are
**Phase 1, step 1 (scaffold) is merged. Step 2 (rules and tooling) is built, in review on `feat/tooling`. Next: step 3 (design tokens).**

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
   - Dark: bg `#0B0F17`, surface `#121826`, inner `#0F1420`, border `#232C3D`, text `#E6EAF2` / `#C3CAD6` / `#8B95A8`, accent `#2DD4BF`, up/down `#3DDC97` / `#FF6B6B` (CB-safe `#4EA8FF` / `#FF9F43`), MA line `#A78BFA`, warning `#F5C451`
   - Light: bg `#F6F7F9`, surface `#FFFFFF`, inner `#F3F5F8`, border `#E3E7EE`, text `#0F172A` / `#334155` / `#5B6678`, accent `#0F766E`, up/down `#15803D` / `#C62828` (CB-safe `#1D63D8` / `#C2410C`), MA line `#7C3AED`, warning `#92400E`
   - Fonts: Inter (UI), JetBrains Mono (prices); tabular numbers
7. **Repo:** git initialised (`main`), private GitHub repo **https://github.com/arjun1237/tickwise** (remote `origin`, SSH). First commit pushed.
8. **Tooling:** MCPs Playwright, Context7 and GitHub added. `gh` CLI logged in via browser (SSH protocol). SSH key set up; git uses Windows OpenSSH (`core.sshCommand`).

## Phase 1, step 1: scaffold (2026-12-23)
- Vite 8, React 19, TanStack Router (file-based, code-split), Tailwind v4, shadcn/ui on Radix. Home and not-found routes only.
- shadcn aliases point into `src/ui-lib/` (`primitives/`, `common/`, `hooks/`, `utils.ts`). Other agreed folders are added when they get their first file.
- `theme.css` still has shadcn's default neutral colours; approved tokens come in step 3. Inter is installed; JetBrains Mono is not yet.
- Run shadcn with `pnpm exec shadcn add <name>`; `npx shadcn` crashed inside this repo.
- **TypeScript is held at 6.0.x:** `typescript-eslint` does not support 7 yet.
- **TanStack Router packages are pinned to exact versions.** nvm's malware firewall blocks them by bare name because of the May 2026 npm compromise (GHSA-g7cv-rxg3-hmpx). Before upgrading, check the new version against the advisory, then install with an exact version.
- pnpm reports pending "skills" approvals for the TanStack packages; left unapproved.

## Phase 1, step 2: rules and tooling (2026-12-23)
- ESLint 10 (import boundaries, raw-colour ban, React and type-aware rules), Prettier, Vitest. `tests/lint-rules.test.ts` proves the custom rules still report problems.
- Hooks with husky + lint-staged: format and lint staged files at commit, typecheck and tests at push. GitHub Actions runs everything plus the build on PRs.
- **Not lefthook:** Windows Smart App Control blocks its unsigned binary, and pnpm blocks its install script.
- **`eslint-config-prettier` is pinned to 10.2.0.** nvm's firewall blocks it by bare name (npm compromise, July 2025: GHSA-f29h-pxvx-f335). Check the advisory before upgrading, then install an exact version.
- `CLAUDE.md` holds the coding rules, including the loading and code-splitting approach.
- `Skeleton` and `Spinner` primitives, and a `loading` prop on `Button`.
- shadcn MCP in `.mcp.json`, run through pnpm.

## Next steps
1. Review and merge the tooling PR.
2. **Phase 1, step 3: design tokens**, then steps 4–7 (see `ROADMAP.md`).

## Open items
- **User to do:** revoke the fine-grained GitHub token that was pasted in chat (no longer used).
- nvm reports its malware definitions as "missing or invalid"; try `nvm doctor`.
- Decide hosting: Vercel or Netlify.
- Pick the ~30 Indian and ~30 US stocks for fixtures (plus the Cross-Border Twin pairs).

## Working agreements
- One branch + PR per step; never commit straight to `main`.
- Explain trade-offs and only adopt outside ideas that fit Tickwise. Don't copy patterns just because another project uses them.
- Signals are always framed as historical statistics with disclaimers, never advice.
