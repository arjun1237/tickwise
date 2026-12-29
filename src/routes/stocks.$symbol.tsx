import { useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, notFound } from '@tanstack/react-router'
import { useState } from 'react'

import { pageTitle, shareTitle } from '@/app/page-title'
import { stocksQuery } from '@/data/queries/stocks'
import { AlertButton } from '@/features/alerts'
import { ChartPanel, MovesPanel, ReadingsPanel } from '@/features/chart'
import { CompareButton } from '@/features/compare'
import { FundamentalsPanel } from '@/features/fundamentals'
import { HiddenFundamentals, HorizonLens } from '@/features/horizon'
import { InstrumentNews } from '@/features/news'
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
import { MoreMenu } from '@/ui-lib/common/more-menu'
import { SectionBoundary } from '@/ui-lib/common/section-boundary'
import { ShareButton } from '@/ui-lib/common/share-button'

import { InstrumentForms, parseFormSearch } from './-instrument-forms'

export const Route = createFileRoute('/stocks/$symbol')({
  validateSearch: parseFormSearch,
  beforeLoad: ({ params }) => {
    // eslint-disable-next-line @typescript-eslint/only-throw-error -- how the router expects it
    if (!symbolPattern.test(params.symbol)) throw notFound()
  },
  head: ({ params }) => pageTitle(params.symbol)(),
  component: StockPage,
})

const share = (stock: Stock) => <ShareButton key={stock.symbol} title={shareTitle(stock)} isSmall />
const actions = (stock: Stock) => (
  <>
    <WatchButton instrument={stock} showText />
    <AlertButton instrument={stock} />
    <MoreMenu>
      <CompareButton instrument={stock} />
      <ThesisButton instrument={stock} />
    </MoreMenu>
  </>
)
const smallWatchButton = (stock: Stock) => <WatchButton instrument={stock} />

function StockPage() {
  const { symbol } = Route.useParams()
  const search = Route.useSearch()
  return (
    <>
      <SectionBoundary errorTitle="Couldn't load this stock" skeleton={<QuoteHeaderSkeleton />}>
        <StockIntro symbol={symbol} />
      </SectionBoundary>
      <InstrumentForms symbol={symbol} {...search} />
    </>
  )
}

function StockIntro({ symbol }: { symbol: string }) {
  const { data: stocks } = useSuspenseQuery(stocksQuery(parseSymbol(symbol).market))
  const horizon = useChartStore((state) => state.horizon)
  const stock = stocks.find((item) => item.symbol === symbol)
  // Belongs to one stock, so another one starts at its latest day
  const [picked, setPicked] = useState<{ symbol: string; day: number | null } | null>(null)
  const day = picked?.symbol === symbol ? picked.day : null
  const setDay = (next: number | null) => setPicked({ symbol, day: next })
  if (!stock) return <p>Tickwise doesn't cover {symbol}.</p>
  return (
    <div className="grid grid-cols-1 gap-4">
      <QuoteHeader instrument={stock} nameAction={share} action={actions} />
      <HorizonLens />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_21rem] xl:grid-rows-[auto_auto_1fr] xl:items-start">
        <ChartPanel symbol={symbol} day={day} onDayChange={setDay} />
        {/* Beside the chart and what follows it, or between them on narrower screens */}
        <div className="grid grid-cols-1 gap-4 xl:row-span-3">
          <BuyZonePanel symbol={symbol} />
          {/* About fundamentals, which Day leaves out */}
          {horizon !== 'day' && <StrongerCompanies stock={stock} action={smallWatchButton} />}
        </div>
        <MovesPanel symbol={symbol} day={day} onDayChange={setDay} />
        <ReadingsPanel symbol={symbol} />
      </div>
      {horizon === 'day' ? (
        <HiddenFundamentals />
      ) : (
        <>
          <FundamentalsPanel stock={stock} />
          <WhatIfPanel stock={stock} />
        </>
      )}
      <ReceiptPanel symbol={symbol} />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <RiskCheck symbol={symbol} />
        <FomoCheck symbol={symbol} />
      </div>
      <InstrumentNews instrument={stock} />
    </div>
  )
}
