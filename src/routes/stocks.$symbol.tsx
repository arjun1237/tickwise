import { useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, notFound } from '@tanstack/react-router'

import { pageTitle } from '@/app/page-title'
import { PlannedPage } from '@/app/planned-page'
import { stocksQuery } from '@/data/queries/stocks'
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

// Temporary: the real page comes in Phase 2
function StockIntro({ symbol }: { symbol: string }) {
  const { data: stocks } = useSuspenseQuery(stocksQuery(parseSymbol(symbol).market))
  const stock = stocks.find((item) => item.symbol === symbol)
  if (!stock) return <p>Tickwise doesn't cover {symbol}.</p>
  return (
    <div className="grid justify-items-start gap-4">
      <PlannedPage title={stock.name}>
        {`${symbol} · ${stock.sector}. Its live chart, indicators and fundamentals will be here.`}
      </PlannedPage>
      <WatchButton stock={stock} showText />
    </div>
  )
}
