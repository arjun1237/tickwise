import { Link, linkOptions, useNavigate, useParams, useSearch } from '@tanstack/react-router'
import type { ReactNode } from 'react'

import { AlertBadge, AlertNotice } from '@/features/alerts'
import { MarketClock, MarketSwitch } from '@/features/market'
import { NewsBanner } from '@/features/news'
import { LevelSwitch, ThemeToggle } from '@/features/preferences'
import { InstrumentSearch } from '@/features/search'
import { ThesisBadge, ThesisNotice } from '@/features/thesis'
import { parseSelection } from '@/lib/market/comparison'
import type { CoveredType, SavedInstrument } from '@/lib/market/instruments'
import { parseSymbol, symbolPattern, toSymbol } from '@/lib/market/symbols'
import type { InstrumentType, Market } from '@/lib/schemas/market-data'
import { forOtherMarket, fromSearch, toSearch } from '@/lib/screener/link'
import { usePreferences } from '@/stores/preferences'

import { Footer } from './footer'
import { PhoneMenu } from './phone-menu'

const pages = linkOptions([
  { to: '/', label: 'Markets' },
  { to: '/watchlist', label: 'Watchlist' },
  { to: '/screener', label: 'Screener' },
  { to: '/compare', label: 'Compare' },
  { to: '/time-machine', label: 'Time Machine' },
  { to: '/theses', label: 'Theses' },
  { to: '/alerts', label: 'Alerts' },
  { to: '/learn', label: 'Learn' },
])

/** The market of the page, and the one the user chose for all other pages. */
function useMarkets() {
  const saved = usePreferences((state) => state.market)
  // The page of a stock, an index, an ETF or a comparison belongs to its market, whichever one was chosen before
  const param = useParams({ strict: false, select: (params) => params.symbol })
  const symbol = param && symbolPattern.test(param) ? param : undefined
  const compared = useSearch({ strict: false, select: ({ stocks }) => parseSelection(stocks)[0] })
  // Filters belong to a market too
  const screened = useSearch({ strict: false, select: ({ market }) => market })
  const index = useParams({ strict: false, select: (params) => toSymbol(params.index) })
  const etf = useParams({ strict: false, select: (params) => toSymbol(params.etf) })
  const pageSymbol = symbol ?? index ?? etf ?? compared
  const instrument: SavedInstrument | undefined =
    (symbol && { symbol, type: 'stock' }) ||
    (index && { symbol: index, type: 'index' }) ||
    (etf && { symbol: etf, type: 'etf' }) ||
    undefined
  const ofPage = pageSymbol ? parseSymbol(pageSymbol).market : screened
  return { market: ofPage ?? saved, ofPage, instrument, compared, screened }
}

/** The frame around every page. */
export function AppShell({ children }: { children: ReactNode }) {
  const level = usePreferences((state) => state.level)
  const { market, instrument } = useMarkets()
  return (
    <div className="flex min-h-dvh flex-col pb-(--phone-menu)">
      <a
        href="#content"
        className="sr-only z-50 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Skip to content
      </a>
      {/* The companies are real, so say on every page that the numbers are not */}
      {import.meta.env.VITE_DATA_SOURCE === 'simulated' && (
        <p
          role="note"
          // Above a modal too, as those also show company names
          className="sticky top-0 z-40 border-b bg-header px-4 py-1.5 text-center text-xs text-warning [body:has([data-slot=dialog-content])_&]:z-51"
        >
          <strong className="font-semibold">Simulated data.</strong> Only the company names are
          real.
        </p>
      )}
      <NewsBanner market={market} symbol={instrument?.symbol} type={instrument?.type} />
      <TopBar />
      <main
        id="content"
        tabIndex={-1}
        data-level={level}
        className="mx-auto w-full max-w-[1360px] flex-1 px-4 py-6 outline-none md:px-6"
      >
        {children}
      </main>
      <Footer />
      <div className="pointer-events-none fixed inset-x-4 bottom-[calc(var(--phone-menu)+1rem)] z-40 grid justify-items-end gap-3">
        <ThesisNotice />
        <AlertNotice />
      </div>
      <PhoneMenu />
    </div>
  )
}

const searchedTypes: CoveredType[] = ['stock', 'index', 'etf']

/** Opens the page of a stock, an index or an ETF. */
function useOpenInstrument() {
  const navigate = useNavigate()
  return (symbol: string, type: InstrumentType) => {
    if (type === 'index') return void navigate({ to: '/indices/$index', params: { index: symbol } })
    if (type === 'etf') return void navigate({ to: '/etfs/$etf', params: { etf: symbol } })
    void navigate({ to: '/stocks/$symbol', params: { symbol } })
  }
}

function TopBar() {
  const navigate = useNavigate()
  const openInstrument = useOpenInstrument()
  const setMarket = usePreferences((state) => state.setMarket)
  const { market, ofPage, compared, screened } = useMarkets()

  const changeMarket = (next: Market) => {
    setMarket(next)
    if (screened) {
      return void navigate({
        to: '/screener',
        // The same filters, as far as they make sense there
        search: (current) => toSearch(forOtherMarket(fromSearch(current, screened)), next),
      })
    }
    if (ofPage) void navigate({ to: compared ? '/compare' : '/' })
  }

  return (
    <header className="border-b bg-header">
      <div className="mx-auto grid max-w-[1360px] grid-cols-1 gap-3 px-4 py-3 md:px-6 md:pb-0">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-3 md:gap-x-4">
          <Link to="/" aria-label="Tickwise" className="flex shrink-0 items-center gap-2.5">
            <Logo />
            <span className="hidden text-lg font-bold tracking-tight sm:inline">Tickwise</span>
          </Link>
          <MarketSwitch market={market} onChange={changeMarket} />
          {/* On its own row on small screens */}
          <InstrumentSearch
            className="order-last min-w-0 basis-full lg:order-none lg:flex-1 lg:basis-0"
            market={market}
            // Only types with a place to go to
            types={searchedTypes}
            label="Search"
            hasShortcut
            onSelect={openInstrument}
          />
          <div className="ml-auto md:ml-0">
            <MarketClock market={market} />
          </div>
          {/* In the phone menu on small screens */}
          <div className="ml-auto hidden items-center gap-2 md:flex">
            <LevelSwitch />
            <ThemeToggle />
          </div>
        </div>
        <nav aria-label="Main" className="hidden text-sm md:block">
          <ul className="flex gap-5">
            {pages.map(({ label, ...page }) => (
              <li key={page.to}>
                <Link
                  {...page}
                  activeOptions={{ exact: page.to === '/' }}
                  className="block border-b-2 border-transparent pt-1 pb-2.5 whitespace-nowrap text-muted-foreground outline-none hover:text-foreground focus-visible:border-ring focus-visible:text-foreground aria-[current=page]:border-primary aria-[current=page]:text-foreground"
                >
                  {label}
                  {page.to === '/theses' && <ThesisBadge />}
                  {page.to === '/alerts' && <AlertBadge />}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  )
}

function Logo() {
  return (
    <svg viewBox="0 0 30 30" aria-hidden className="size-[30px]">
      <rect width="30" height="30" rx="8" className="fill-primary" />
      <path
        d="M7 19l5-5 4 3 7-8"
        className="fill-none stroke-primary-foreground"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
