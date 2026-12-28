import { createFileRoute, notFound } from '@tanstack/react-router'

import { pageTitle } from '@/app/page-title'
import { useEtfs } from '@/data/queries/instruments'
import { EtfChartPanel, ReadingsPanel } from '@/features/chart'
import { EtfContentsPanel, EtfCostPanel } from '@/features/etfs'
import { HorizonLens } from '@/features/horizon'
import { QuoteHeader, QuoteHeaderSkeleton } from '@/features/quote'
import { FomoCheck, RiskCheck } from '@/features/reality-check'
import { BuyZonePanel, ReceiptPanel } from '@/features/signals'
import { parseSymbol, symbolPattern } from '@/lib/market/symbols'
import { SectionBoundary } from '@/ui-lib/common/section-boundary'

// The parameter isn't called `symbol`, as the frame treats that one as a stock
export const Route = createFileRoute('/etfs/$etf')({
  beforeLoad: ({ params }) => {
    // eslint-disable-next-line @typescript-eslint/only-throw-error -- how the router expects it
    if (!symbolPattern.test(params.etf)) throw notFound()
  },
  head: ({ params }) => pageTitle(params.etf)(),
  component: EtfPage,
})

function EtfPage() {
  const { etf } = Route.useParams()
  return (
    <SectionBoundary
      errorTitle="Couldn't load this ETF"
      skeleton={<QuoteHeaderSkeleton hasActions={false} />}
    >
      <EtfIntro symbol={etf} />
    </SectionBoundary>
  )
}

/** Like the page of a stock, with what is inside and what it costs instead of the fundamentals. */
function EtfIntro({ symbol }: { symbol: string }) {
  const etf = useEtfs(parseSymbol(symbol).market).find((item) => item.symbol === symbol)
  if (!etf) return <p>Tickwise doesn&apos;t cover the ETF {symbol}.</p>
  return (
    <div className="grid grid-cols-1 gap-4">
      <QuoteHeader instrument={etf} />
      <HorizonLens hasFundamentals={false} />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_21rem] xl:grid-rows-[auto_1fr] xl:items-start">
        <EtfChartPanel symbol={symbol} />
        {/* Beside the chart and what follows it, or between them on narrower screens */}
        <div className="grid grid-cols-1 xl:row-span-2">
          <BuyZonePanel symbol={symbol} />
        </div>
        <ReadingsPanel symbol={symbol} />
      </div>
      <EtfContentsPanel etf={etf} />
      <EtfCostPanel etf={etf} />
      <ReceiptPanel symbol={symbol} noun="ETF" />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <RiskCheck symbol={symbol} noun="ETF" />
        <FomoCheck symbol={symbol} noun="ETF" />
      </div>
    </div>
  )
}
