import { useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'

import { useLiveQuotes } from '@/data/queries/quotes'
import { stocksQuery } from '@/data/queries/stocks'
import { ThemeToggle } from '@/features/preferences'
import { direction, formatLevel, formatPercent, formatPrice } from '@/lib/format/numbers'
import { markets } from '@/lib/market/markets'
import { marketSchema, type Market } from '@/lib/schemas/market-data'
import { SectionBoundary } from '@/ui-lib/common/section-boundary'
import { Skeleton } from '@/ui-lib/primitives/skeleton'

export const Route = createFileRoute('/')({
  component: Home,
})

// Temporary: shows the live simulated prices until the market overview replaces it
// (Phase 1, step 7)
const moveColour = { up: 'text-up', down: 'text-down', flat: 'text-muted-foreground' }

function Home() {
  return (
    <main className="mx-auto grid max-w-5xl grid-cols-1 gap-6 p-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold tracking-tight">Tickwise</h1>
        <ThemeToggle />
      </header>

      <div className="grid grid-cols-1 items-start gap-6 md:grid-cols-2">
        {marketSchema.options.map((market) => (
          <section key={market} className="rounded-xl border bg-card">
            <h2 className="border-b px-4 py-3 font-semibold">{markets[market].name}</h2>
            <SectionBoundary errorTitle="Couldn't load prices" skeleton={<PricesSkeleton />}>
              <Prices market={market} />
            </SectionBoundary>
          </section>
        ))}
      </div>
    </main>
  )
}

function Prices({ market }: { market: Market }) {
  const { data: stocks } = useSuspenseQuery(stocksQuery(market))
  const { indices } = markets[market]
  const rows = [...indices, ...stocks]
  const quotes = useLiveQuotes(rows.map(({ symbol }) => symbol))

  return (
    <ul className="divide-y">
      {rows.map((stock, i) => {
        const quote = quotes[i]!
        const change = quote.price / quote.previousClose - 1
        return (
          <li key={stock.symbol} className="flex h-14 items-center justify-between gap-4 px-4">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{stock.name}</p>
              <p className="text-xs text-muted-foreground">{stock.symbol}</p>
            </div>
            <div className="shrink-0 text-right font-mono text-sm">
              <p>{(i < indices.length ? formatLevel : formatPrice)(quote.price, market)}</p>
              <p className={`text-xs ${moveColour[direction(change)]}`}>{formatPercent(change)}</p>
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
      {Array.from({ length: 33 }, (_, i) => (
        <div key={i} className="flex h-14 items-center justify-between gap-4 px-4">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-8 w-20" />
        </div>
      ))}
    </div>
  )
}
