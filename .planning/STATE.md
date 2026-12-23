# Tickwise: Current state

**Last updated:** 2026-12-23
**Read first in a new session:** this file, then `PROJECT.md` (decisions) and `ROADMAP.md` (detailed phase steps).

## Where we are
**Phase 0 (plan and design) is complete. Next: Phase 1, step 1 (scaffold).**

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

## Next steps
1. **Phase 1, step 1: scaffold** on a feature branch → pull request for review.
2. Then Phase 1, steps 2–7 (see `ROADMAP.md`).

## Open items
- **User to do:** revoke the fine-grained GitHub token that was pasted in chat (no longer used).
- shadcn MCP: set up right after the scaffold.
- Decide hosting: Vercel or Netlify.
- Pick the ~30 Indian and ~30 US stocks for fixtures (plus the Cross-Border Twin pairs).

## Working agreements
- One branch + PR per step; never commit straight to `main`.
- Explain trade-offs and only adopt outside ideas that fit Tickwise. Don't copy patterns just because another project uses them.
- Signals are always framed as historical statistics with disclaimers, never advice.
