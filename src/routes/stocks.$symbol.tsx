import { useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, notFound } from '@tanstack/react-router'

import { pageTitle } from '@/app/page-title'
import { stocksQuery } from '@/data/queries/stocks'
import { ChartPanel, ReadingsPanel } from '@/features/chart'
import { CompareButton } from '@/features/compare'
import { FundamentalsPanel } from '@/features/fundamentals'
import { HiddenFundamentals, HorizonLens } from '@/features/horizon'
import { CompanyNews } from '@/features/news'
import { StrongerCompanies } from '@/features/peers'
import { QuoteHeader, QuoteHeaderSkeleton } from '@/features/quote'
import { FomoCheck, RiskCheck } from '@/features/reality-check'
import { BuyZonePanel, ReceiptPanel } from '@/features/signals'
import { ThesisButton } from '@/features/thesis'
import { WatchButton } from '@/features/watchlist'
import { WhatIfPanel } from '@/features/what-if'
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

const actions = (stock: Stock) => (
  <>
    <WatchButton stock={stock} showText />
    <CompareButton stock={stock} />
    <ThesisButton stock={stock} />
  </>
)
const smallWatchButton = (stock: Stock) => <WatchButton stock={stock} />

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
      <QuoteHeader stock={stock} action={actions} />
      <HorizonLens />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_21rem] xl:grid-rows-[auto_1fr] xl:items-start">
        <ChartPanel symbol={symbol} />
        {/* Beside both the chart and the readings, or between them on narrower screens */}
        <div className="grid grid-cols-1 gap-4 xl:row-span-2">
          <BuyZonePanel symbol={symbol} />
          {/* About fundamentals, which Day leaves out */}
          {horizon !== 'day' && <StrongerCompanies stock={stock} action={smallWatchButton} />}
        </div>
        <ReadingsPanel symbol={symbol} />
      </div>
      <ReceiptPanel symbol={symbol} />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <RiskCheck symbol={symbol} />
        <FomoCheck symbol={symbol} />
      </div>
      <CompanyNews stock={stock} />
      {horizon === 'day' ? (
        <HiddenFundamentals />
      ) : (
        <>
          <WhatIfPanel stock={stock} />
          <FundamentalsPanel stock={stock} />
        </>
      )}
    </div>
  )
}
