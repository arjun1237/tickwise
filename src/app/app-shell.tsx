import { Link, linkOptions, useNavigate, useParams } from '@tanstack/react-router'
import type { ReactNode } from 'react'

import { MarketClock, MarketSwitch } from '@/features/market'
import { LevelSwitch, ThemeToggle } from '@/features/preferences'
import { StockSearch } from '@/features/search'
import { parseSymbol, symbolPattern } from '@/lib/market/symbols'
import type { Market } from '@/lib/schemas/market-data'
import { usePreferences } from '@/stores/preferences'

const pages = linkOptions([
  { to: '/', label: 'Markets' },
  { to: '/watchlist', label: 'Watchlist' },
  { to: '/screener', label: 'Screener' },
  { to: '/compare', label: 'Compare' },
  { to: '/twins', label: 'Twins' },
  { to: '/time-machine', label: 'Time Machine' },
  { to: '/theses', label: 'Theses' },
])

const isSimulated = import.meta.env.VITE_DATA_SOURCE === 'simulated'

/** The frame around every page. */
export function AppShell({ children }: { children: ReactNode }) {
  const level = usePreferences((state) => state.level)
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#content"
        className="sr-only z-50 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Skip to content
      </a>
      {/* The companies are real, so say on every page that the numbers are not */}
      {isSimulated && (
        <p
          role="note"
          className="sticky top-0 z-40 border-b bg-header px-4 py-1.5 text-center text-xs text-warning"
        >
          <strong className="font-semibold">Simulated data.</strong> Only the company names are
          real.
        </p>
      )}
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
    </div>
  )
}

function TopBar() {
  const navigate = useNavigate()
  const savedMarket = usePreferences((state) => state.market)
  const setMarket = usePreferences((state) => state.setMarket)

  // A stock page belongs to its stock's market, whichever one was chosen before
  const symbol = useParams({ strict: false, select: (params) => params.symbol })
  const pageMarket = symbol && symbolPattern.test(symbol) ? parseSymbol(symbol).market : undefined
  const market = pageMarket ?? savedMarket

  const changeMarket = (next: Market) => {
    setMarket(next)
    if (pageMarket) void navigate({ to: '/' })
  }

  return (
    <header className="border-b bg-header">
      <div className="mx-auto grid max-w-[1360px] grid-cols-1 gap-3 px-4 pt-3 md:px-6">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-3 md:gap-x-4">
          <Link to="/" aria-label="Tickwise" className="flex shrink-0 items-center gap-2.5">
            <Logo />
            <span className="hidden text-lg font-bold tracking-tight sm:inline">Tickwise</span>
          </Link>
          <MarketSwitch market={market} onChange={changeMarket} />
          {/* On its own row with the clock on small screens */}
          <div className="order-last flex min-w-0 basis-full items-center gap-3 lg:order-none lg:flex-1 lg:basis-0">
            <StockSearch
              className="min-w-0 flex-1"
              market={market}
              onSelect={(selected) =>
                void navigate({ to: '/stocks/$symbol', params: { symbol: selected } })
              }
            />
            <MarketClock market={market} />
          </div>
          <div className="ml-auto flex items-center gap-2">
            <LevelSwitch />
            <ThemeToggle />
          </div>
        </div>
        <nav
          aria-label="Main"
          className="-mx-4 flex [scrollbar-width:none] overflow-x-auto px-4 text-sm md:mx-0 md:px-0"
        >
          <ul className="flex gap-5">
            {pages.map(({ label, ...page }) => (
              <li key={page.to}>
                <Link
                  {...page}
                  activeOptions={{ exact: page.to === '/' }}
                  className="block border-b-2 border-transparent pt-1 pb-2.5 whitespace-nowrap text-muted-foreground outline-none hover:text-foreground focus-visible:border-ring focus-visible:text-foreground aria-[current=page]:border-primary aria-[current=page]:text-foreground"
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  )
}

function Footer() {
  return (
    <footer className="border-t bg-header">
      <div className="mx-auto grid max-w-[1360px] gap-4 px-4 py-6 text-sm text-muted-foreground md:px-6">
        <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3">
          <p className="font-semibold text-foreground">Tickwise</p>
          <nav aria-label="Footer">
            <ul className="flex flex-wrap gap-x-5 gap-y-1">
              {pages.map(({ label, ...page }) => (
                <li key={page.to}>
                  <Link
                    {...page}
                    className="block rounded-sm py-1 outline-none hover:text-foreground focus-visible:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <div className="grid gap-1 text-xs">
          <p>Signals are historical statistics, not investment advice.</p>
          {isSimulated && (
            <p>Prices, company accounts and all other figures are simulated, not market data.</p>
          )}
        </div>
      </div>
    </footer>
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
