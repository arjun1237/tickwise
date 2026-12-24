import { useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, notFound } from '@tanstack/react-router'

import { pageTitle } from '@/app/page-title'
import { stocksQuery } from '@/data/queries/stocks'
import { ChartPanel } from '@/features/chart'
import { FundamentalsPanel } from '@/features/fundamentals'
import { HiddenFundamentals, HorizonLens } from '@/features/horizon'
import { QuoteHeader, QuoteHeaderSkeleton } from '@/features/quote'
import { BuyZonePanel, ReceiptPanel } from '@/features/signals'
import { WatchButton } from '@/features/watchlist'
import { parseSymbol, symbolPattern } from '@/lib/market/symbols'
import type { Stock } from '@/lib/schemas/market-data'
import { useChartStore } from '@/stores/chart'
import { SectionBoundary } from '@/ui-lib/common/section-boundary'

export const Route = createFileRoute('/stocks/$symbol')({
  beforeLoad: ({ params }) => {
    // eslint-disable-next-line @typescript-eslint/only-throw-error -- how the router expects it
    if (!symbolPattern.test(params.symbol)) throw notFound()
  },
  head: ({ params }) => pageTitle(params.symbol)(),
  component: StockPage,
})

const watchButton = (stock: Stock) => <WatchButton stock={stock} showText />

function StockPage() {
  const { symbol } = Route.useParams()
  return (
    <SectionBoundary errorTitle="Couldn't load this stock" skeleton={<QuoteHeaderSkeleton />}>
      <StockIntro symbol={symbol} />
    </SectionBoundary>
  )
}

function StockIntro({ symbol }: { symbol: string }) {
  const { data: stocks } = useSuspenseQuery(stocksQuery(parseSymbol(symbol).market))
  const horizon = useChartStore((state) => state.horizon)
  const stock = stocks.find((item) => item.symbol === symbol)
  if (!stock) return <p>Tickwise doesn't cover {symbol}.</p>
  return (
    <div className="grid grid-cols-1 gap-4">
      <QuoteHeader stock={stock} action={watchButton} />
      <HorizonLens />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_21rem] xl:items-start">
        <ChartPanel symbol={symbol} />
        <BuyZonePanel symbol={symbol} />
      </div>
      <ReceiptPanel symbol={symbol} />
      {horizon === 'day' ? <HiddenFundamentals /> : <FundamentalsPanel stock={stock} />}
    </div>
  )
}
