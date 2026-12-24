import { useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, notFound } from '@tanstack/react-router'

import { pageTitle } from '@/app/page-title'
import { stocksQuery } from '@/data/queries/stocks'
import { ChartPanel } from '@/features/chart'
import { WatchButton } from '@/features/watchlist'
import { parseSymbol, symbolPattern } from '@/lib/market/symbols'
import { SectionBoundary } from '@/ui-lib/common/section-boundary'
import { Skeleton } from '@/ui-lib/primitives/skeleton'

export const Route = createFileRoute('/stocks/$symbol')({
  beforeLoad: ({ params }) => {
    // eslint-disable-next-line @typescript-eslint/only-throw-error -- how the router expects it
    if (!symbolPattern.test(params.symbol)) throw notFound()
  },
  head: ({ params }) => pageTitle(params.symbol)(),
  component: StockPage,
})

function StockPage() {
  const { symbol } = Route.useParams()
  return (
    <SectionBoundary errorTitle="Couldn't load this stock" skeleton={<Skeleton className="h-28" />}>
      <StockIntro symbol={symbol} />
    </SectionBoundary>
  )
}

function StockIntro({ symbol }: { symbol: string }) {
  const { data: stocks } = useSuspenseQuery(stocksQuery(parseSymbol(symbol).market))
  const stock = stocks.find((item) => item.symbol === symbol)
  if (!stock) return <p>Tickwise doesn't cover {symbol}.</p>
  return (
    <div className="grid grid-cols-1 gap-4">
      {/* The quote header with the price replaces this in Phase 2, step 3 */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{stock.name}</h1>
          <p className="text-sm text-muted-foreground">
            {symbol} · {stock.sector}
          </p>
        </div>
        <WatchButton stock={stock} showText />
      </div>
      <ChartPanel symbol={symbol} />
    </div>
  )
}
