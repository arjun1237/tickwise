import { useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'

import { useLiveQuotes } from '@/data/queries/quotes'
import { stocksQuery } from '@/data/queries/stocks'
import { PaletteSwitch, ThemeToggle } from '@/features/preferences'
import type { Market } from '@/lib/schemas/market-data'
import { SectionBoundary } from '@/ui-lib/common/section-boundary'
import { Skeleton } from '@/ui-lib/primitives/skeleton'

export const Route = createFileRoute('/')({
  component: Home,
})

// Temporary: shows the live simulated prices until the market overview replaces it
// (Phase 1, step 7)
const markets = [
  { market: 'IN', title: 'India', price: priceFormat('en-IN', 'INR') },
  { market: 'US', title: 'United States', price: priceFormat('en-US', 'USD') },
] as const

const percentFormat = new Intl.NumberFormat('en', {
  style: 'percent',
  minimumFractionDigits: 2,
  signDisplay: 'exceptZero',
})

function priceFormat(locale: string, currency: string) {
  return new Intl.NumberFormat(locale, { style: 'currency', currency })
}

function Home() {
  return (
    <main className="mx-auto grid max-w-5xl grid-cols-1 gap-6 p-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold tracking-tight">Tickwise</h1>
        <div className="flex items-center gap-2">
          <PaletteSwitch />
          <ThemeToggle />
        </div>
      </header>

      <div className="grid grid-cols-1 items-start gap-6 md:grid-cols-2">
        {markets.map(({ market, title, price }) => (
          <section key={market} className="rounded-xl border bg-card">
            <h2 className="border-b px-4 py-3 font-semibold">{title}</h2>
            <SectionBoundary errorTitle="Couldn't load prices" skeleton={<PricesSkeleton />}>
              <Prices market={market} price={price} />
            </SectionBoundary>
          </section>
        ))}
      </div>
    </main>
  )
}

function Prices({ market, price }: { market: Market; price: Intl.NumberFormat }) {
  const { data: stocks } = useSuspenseQuery(stocksQuery(market))
  const quotes = useLiveQuotes(stocks.map(({ symbol }) => symbol))

  return (
    <ul className="divide-y">
      {stocks.map((stock, i) => {
        const quote = quotes[i]!
        const change = quote.price / quote.previousClose - 1
        return (
          <li key={stock.symbol} className="flex h-14 items-center justify-between gap-4 px-4">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{stock.name}</p>
              <p className="text-xs text-muted-foreground">{stock.symbol}</p>
            </div>
            <div className="shrink-0 text-right font-mono text-sm">
              <p>{price.format(quote.price)}</p>
              <p className={change < 0 ? 'text-xs text-down' : 'text-xs text-up'}>
                {percentFormat.format(change)}
              </p>
            </div>
          </li>
        )
      })}
    </ul>
  )
}

function PricesSkeleton() {
  return (
    <div className="divide-y">
      {Array.from({ length: 30 }, (_, i) => (
        <div key={i} className="flex h-14 items-center justify-between gap-4 px-4">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-8 w-20" />
        </div>
      ))}
    </div>
  )
}
