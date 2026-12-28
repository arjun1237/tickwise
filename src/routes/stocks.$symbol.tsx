import { useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, notFound } from '@tanstack/react-router'
import { useState } from 'react'

import { pageTitle } from '@/app/page-title'
import { stocksQuery } from '@/data/queries/stocks'
import { AlertButton, AlertDialog } from '@/features/alerts'
import { ChartPanel, MovesPanel, ReadingsPanel } from '@/features/chart'
import { CompareButton } from '@/features/compare'
import { FundamentalsPanel } from '@/features/fundamentals'
import { HiddenFundamentals, HorizonLens } from '@/features/horizon'
import { CompanyNews } from '@/features/news'
import { StrongerCompanies } from '@/features/peers'
import { QuoteHeader, QuoteHeaderSkeleton } from '@/features/quote'
import { FomoCheck, RiskCheck } from '@/features/reality-check'
import { BuyZonePanel, ReceiptPanel } from '@/features/signals'
import { ThesisButton, ThesisDialog } from '@/features/thesis'
import { WatchButton } from '@/features/watchlist'
import { WhatIfPanel } from '@/features/what-if'
import { toAlertId } from '@/lib/alerts/alerts'
import { parseSymbol, symbolPattern } from '@/lib/market/symbols'
import type { Stock } from '@/lib/schemas/market-data'
import { useChartStore } from '@/stores/chart'
import { SectionBoundary } from '@/ui-lib/common/section-boundary'
import { useCloseModal } from '@/ui-lib/common/use-close-modal'

interface StockSearchParams {
  /** Opens a modal over the page */
  form?: 'thesis' | 'alert'
  /** The alert to edit in it, instead of a new one */
  edit?: string
}

export const Route = createFileRoute('/stocks/$symbol')({
  validateSearch: ({ form, edit }: Record<string, unknown>): StockSearchParams => {
    if (form === 'alert') return { form, edit: toAlertId(edit) }
    return form === 'thesis' ? { form } : {}
  },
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
    <AlertButton stock={stock} />
  </>
)
const smallWatchButton = (stock: Stock) => <WatchButton stock={stock} />

function StockPage() {
  const { symbol } = Route.useParams()
  const { form, edit } = Route.useSearch()
  const navigate = Route.useNavigate()
  const closeForm = useCloseModal(
    (options) => void navigate({ search: {}, replace: true, resetScroll: false, ...options }),
  )
  return (
    <>
      <SectionBoundary errorTitle="Couldn't load this stock" skeleton={<QuoteHeaderSkeleton />}>
        <StockIntro symbol={symbol} />
      </SectionBoundary>
      {form === 'thesis' && <ThesisDialog symbol={symbol} onClose={closeForm} />}
      {form === 'alert' && (
        <AlertDialog
          symbol={symbol}
          editing={edit}
          onEdit={(id) =>
            void navigate({
              search: { form, edit: id },
              replace: true,
              state: true,
              resetScroll: false,
            })
          }
          onClose={closeForm}
        />
      )}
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
      <QuoteHeader instrument={stock} action={actions} />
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
      <CompanyNews stock={stock} />
    </div>
  )
}
