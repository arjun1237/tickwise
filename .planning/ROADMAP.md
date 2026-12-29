# Tickwise: Roadmap

Each phase ends with something usable in the browser, on simulated data.
Workflow: one branch + pull request per step; update `STATE.md` after every step.

## Phase 0: Plan and design ✅ Done
Stack, competitor research, feature list, folder structure, dark + light stock-page designs, planning docs, GitHub repo.

## Phase 1: Foundation ✅ Done
1. **Scaffold:** Vite + React + TS (pnpm), Tailwind v4, shadcn/ui, TanStack Router, in the agreed folder structure.
2. **Rules and tooling:** ESLint (incl. `eslint-plugin-boundaries` import rules, lint ban on raw colours), Prettier, Vitest, `CLAUDE.md` with coding rules, shadcn MCP (`npx shadcn@latest mcp init --client claude`). Automatic checks: Prettier + ESLint on staged files at commit; typecheck + Vitest at push; all of these plus the build in GitHub Actions on every PR.
3. **Design tokens:** approved dark/light colours, fonts, spacing in `src/styles/theme.css`; theme toggle. Charts read the same CSS variables.
4. **Fake backend:** MSW, seeded price simulator, simulated live tick stream (same interface as the future WebSocket), adjustable response delay and failures to exercise loading and error states, fixtures for ~30 IN + ~30 US stocks.
5. **Market layer:** IN/US config (currency, lakh/crore vs M/B, trading hours, holidays, indices); symbols with exchange prefix (`NSE:RELIANCE`, `NASDAQ:AAPL`).
6. **App shell:** top bar (logo, market switch, search, nav, market clock, Beginner ⇄ Pro), layout, empty route pages.
7. **First screens:** market overview (indices, gainers/losers, sector heatmap, market mood) and watchlist (Dexie). Each section with its own skeleton and an error state with retry; heatmap lazy-loaded.
8. **Day Story** on the overview: the day played back, with its turning points and who moved the market (asked for by the user after Phase 3). ✅

Done when: switch markets, search, see ticking prices on the overview, watchlist survives reload.

## Phase 2: Stock page ✅ Done
1. Indicator library in pure TS with Vitest tests (SMA, EMA, RSI, MACD, BB, ATR, VWAP, Supertrend). ✅
2. Live chart (Lightweight Charts v5): candles/line/Heikin-Ashi, timeframes 1m–1M, live ticks, indicator panes, saved layouts. ✅
3. Quote header: price, change, day and 52-week ranges, actions. ✅
4. Fundamentals: ratio tiles vs own history and sector, 10-year financials, shareholding. ✅
5. Footer on every page, with six information pages: How it works, Glossary, Data and methods, About, Disclaimer, Privacy. ✅
6. Explanations: a "?" beside terms, a glossary with abbreviations, and a Learn page with drawings. ✅
7. **Horizon Lens:** Day / Month / Year reshapes chart, indicators and sections (Day hides fundamentals). ✅
8. Add Playwright smoke tests for the main journeys. ✅

Done when: stock page matches the approved mockup with a working chart.

## Phase 3: Signals ✅ Done
Rules and reasons are in `SIGNALS.md`.
1. Backtest engine in `src/lib/signals`. ✅
2. **Buy zones** per horizon, drawn as chart bands, with stop-loss and target. ✅
3. **Signal receipts:** occurrences, win rate with its likely range, average result, worst loss, a verdict against buying at any time, list of past trades. ✅
4. Plain-language indicators, Beginner ⇄ Pro content, risk reality check, FOMO check. ✅
5. Change since the open and over a year beside the day and 52-week ranges (asked for by the user). ✅
6. Similar companies with stronger fundamentals, below the buy zone (asked for by the user). ✅

Done when: for all three horizons, every stock shows a buy zone or says why there is none, with a receipt or the reason why there are too few trades.

## Phase 4: Compare ✅ Done
1. Compare up to 5 stocks: normalised performance, side-by-side fundamentals, valuation vs sector. ✅
2. Battle mode: head-to-head scorecard and factor radar. ✅
3. **Watchlist that remembers** (asked for by the user on 2026-12-25, with extensive research first): what changed since the last visit, the price and reason when a stock was added, richer rows that can be sorted, a check for stocks that are too similar, and starter stocks on the empty page. ✅
4. **More on the overview, below the heatmap** (asked for by the user on 2026-12-25, with extensive research first): moves that are unusual for that stock, sectors over a day, week, month and year, and stocks near their 52-week high or low. No earnings dates or events, as the data has none. News is step 6. ✅
5. Dividends (asked for by the user on 2026-12-25): an "Include dividends" switch on the Compare chart, which needs simulated ex-dividend dates, and a chart of the dividend per share by year on the stock page. ✅
6. **News** (asked for by the user on 2026-12-25): about five market stories on the overview and the company's stories on the stock page, each with its source, time and link. Until there is a backend these are neutral sample stories, labelled "Sample", without invented events or real publishers' names. The stock page also links out to real news: a Google News search, and official filings (SEC or NSE). Say "published before the move", never "rose because of". Real headlines need a server and a licence to display them. ✅

Cross-Border Twins was once step 3. The user dropped it on 2026-12-25, along with comparing Indian with US stocks.

Done when: up to 5 stocks of one market can be compared and shared as a link, with or without dividends.

## Phase 5: Differentiators ✅ Done
1. **Time Machine:** past date with the future hidden, make a call, reveal, score over time. Chart types, indicators and drawing on the chart. ✅
2. **Thesis Tracker:** checkable conditions, alert when one breaks. ✅
3. **Screener:** fundamental + technical filters, saved screens. The virtualised table waits until a market has several hundred stocks. ✅
4. What-if valuation (growth / P/E sliders, reverse DCF). ✅
5. "Why is it moving" chart markers, alerts, and a market clock with the hours of both markets. ✅

Done when: every planned feature works on simulated data, so the UI is complete.

## Phase 6: Beyond stocks
Indices, ETFs (gold ETFs too), REITs and InvITs, on simulated data. Agreed with the user on 2026-12-28, after looking at the public pages of Groww, Tickertape, Zerodha, TradingView, Yahoo Finance and StockAnalysis.

1. **Phone menu:** a bar at the bottom (Markets, Watchlist, Screener, Alerts, More). "More" is a panel with the other pages in groups (Explore, My space, Practise and learn), Beginner/Pro and the theme, and shows a badge when a thesis breaks. Desktop keeps the top menu and gets a Learn link. Before, Theses and Alerts were out of sight at 390 px. ✅
2. **Types:** every instrument is a stock, index, ETF or REIT/InvIT in `lib/schemas`, and search shows which. Nothing else changes for the user. Write the API spec for the backend after this step. ✅
3. **Index pages:** the index tiles on Markets open them. Chart, what moved the index today, and its main companies with their weights. ✅
4. **ETF pages:** the layout of a stock page, with "What's inside" and "What it costs you" (in money over the years, not only a percentage) instead of the fundamentals. ✅
5. **ETFs across the app**, one PR each:
   - a. Watchlist, alerts and theses. Alerts and the watchlist take indices too, theses don't. ✅
   - b. Screener: a switch for the type, each with its own filters. ✅
   - c. Compare: the first pick sets the type and the market. Costs, returns, and how much two ETFs overlap. Index pages list the ETFs that track them. ✅
   - d. News on index and ETF pages (asked for by the user on 2026-12-28), as on a stock page: the stories, the price since each one, and links to real news. An index gets stories about the index and its largest companies. An ETF gets those of what it follows, or of gold, and those about the fund itself. `/api/news?symbol=` stays the address. Sample stories link to lessons, as they do now. No company filings. ✅
6. **REITs and InvITs:** the chart first, as on every page, then the payouts, split into what they are made of, as a part can be the investor's own money coming back. One PR each, agreed with the user on 2026-12-28:
   - a. Pages: payouts, what the trust owns, chart, buy zone, checks and news. Found by search. ✅
   - b. Watchlist, alerts and theses, with "the yearly payout isn't cut" as a condition. ✅
   - c. Screener: a third type, with payout yield, the part of own money and what it owns as filters. ✅
   - d. Compare: returns with and without payouts, and what the payouts are made of. REITs and InvITs of one market can be compared with each other, always labelled. ✅
7. **Ways to invest:** a section on Markets below Day Story, and entries for all new terms on Learn and in the glossary. ✅

Rules for all steps:
- Types never mix in rankings or comparisons. Movers, mood and heatmap stay stocks only.
- A figure that doesn't apply to a type is left out, not shown as a blank.
- Buy zone and signal receipts work for ETFs, not for indices, which nobody can buy directly. What-if valuation and the battle stay stocks only.
- Time Machine doesn't change.

Done when: on a phone or a desktop, a beginner can go from an index to its companies and ETFs, and compare two ETFs.

Not in this phase: IPOs and mutual funds (see "Later"). Futures and options, crypto, currencies and single bonds aren't planned.

## Phase 7: Pro only
Asked for by the user on 2026-12-29: no choice between Beginner and Pro any more, everyone gets Pro.

1. **Remove the switch and the level:**
   - The switch in the top bar and in "More" on phones, and `level` in `stores/preferences`. A `level` saved in a browser is ignored, while market and theme stay.
   - About 35 files in `src` read the level. Each keeps what Pro shows, and texts, heights and skeletons for Beginner only are deleted. Check whether anything else depends on it, such as the tighter spacing in Pro.
   - The texts that mention it: How it works, About and Privacy. Also the phone menu test, `PROJECT.md` and the rest of the docs.
   - Before deleting, list the explanations that only Beginner has. If one is needed to read a figure correctly, such as why own money comes back in a payout, tell the user and suggest a `HelpTip` or a line on Learn.

2. **Decided on 2026-12-29, after the list was shown to the user ("do what's best"):** delete all texts that only Beginner has, including "You own", "You can earn from" and "What can go wrong" on the "Ways to invest" cards. Learn covers most of that, and the cards link there. Don't ask again. Nothing is deleted yet. Add these, as Pro would otherwise lose something needed to read a figure:
   - `indicator` in the glossary: all indicators come from the same past prices, so several that agree are not separate proof.
   - `buyZone`: on the chart, it is the shaded band.
   - `similarCompany`: one can cost less for its profit partly because its price fell.
   - `pe`: there is none after a loss. `debtToEquity`: it says little about banks and other lenders, as borrowing is their business.
   - Trust page, "What it is made of": a `HelpTip` with the existing `payoutParts`.
   - Thesis condition "Fall from its high": a term of its own instead of `worstFall`. It counts from the highest close since the thesis was written.
   - Screener filters "Past month" (30 days) and "Past year" (365 days): a term, which also says that dividends and payouts are left out. "Years profit rose": a term that says it covers the last 10 years.
   - ETF costs, slider "Growth before the fee": a `HelpTip` that says it is the user's assumption, not a forecast.
   - Learn, topic `payout-parts`: in the US, buildings lose value on paper without costing cash, and this part lowers the price you paid for tax. Why own money comes back is already in `ownMoneyBack`, on both the trust page and Compare.
3. **Spacing:** the tighter spacing of Pro (`[data-level='pro']` in `theme.css`, set on `<main>`) becomes permanent, for page content only. The top bar, footer and modals keep theirs.

Done when: nothing in the app or its code knows a level, every page looks as Pro did before, and terms are still explained by `HelpTip`, the glossary and Learn.

## Later: backend and launch
**Hosting: Vercel** (decided on 2026-12-27). The frontend is live at https://tickwise-plum.vercel.app since 2026-12-28:
- Start on the free Hobby plan, on simulated data. Move to Pro before any commercial use.
- Done by the user on 2026-12-28: model training is turned off, and Vercel can access the repo on GitHub.
- Done in `vercel.json`: every address of the app is answered with `index.html`, so that links to a stock open directly. `/api` and `/assets` are left out, so a missing file there is a 404 and not a page.
- For the backend: a live connection closes after 5 minutes at most on Hobby and 13 on Pro. The app reconnects by itself. Check that FastAPI's own WebSockets work there, as Vercel's guide shows only Node.js and Socket.IO.

The market data provider is still open.

**More types:** an IPO calendar needs a source of real listings. Mutual funds matter a lot in India, but need the most new design. AMFI publishes their daily prices, so check its terms of use. With both, group the desktop menu too, or move it to a sidebar.

Python/FastAPI backend in its own repo, following `lib/schemas` (via OpenAPI), licensed data (~₹50k–70k/month estimate: delayed for free users, real-time for paid), auth, cloud sync, LLM explanations, payments, deployment, mobile app. Switching to real data touches only `src/data/` plus turning MSW off.

Footer at launch: Contact (needs a public address), Terms (needs a legal entity and a lawyer's review), the source and delay of the market data, and any regulatory details (SEBI/SEC). Also have Privacy and Disclaimer reviewed. They wait for the data provider and registration decisions.

Check before using real Indian prices: SEBI limits how recent the prices used for education may be, which could affect Time Machine. The delay was three months and is reported to be 30 days now. This comes from news summaries, so read SEBI's circulars.
