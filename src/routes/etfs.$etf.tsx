import { createFileRoute, notFound } from '@tanstack/react-router'

import { pageTitle, shareTitle } from '@/app/page-title'
import { useEtfs } from '@/data/queries/instruments'
import { AlertButton } from '@/features/alerts'
import { FundChartPanel, ReadingsPanel } from '@/features/chart'
import { CompareButton } from '@/features/compare'
import { EtfContentsPanel, EtfCostPanel } from '@/features/etfs'
import { HorizonLens } from '@/features/horizon'
import { InstrumentNews } from '@/features/news'
import { QuoteHeader, QuoteHeaderSkeleton } from '@/features/quote'
import { FomoCheck, RiskCheck } from '@/features/reality-check'
import { BuyZonePanel, ReceiptPanel } from '@/features/signals'
import { ThesisButton } from '@/features/thesis'
import { WatchButton } from '@/features/watchlist'
import { parseSymbol, symbolPattern } from '@/lib/market/symbols'
import type { Etf } from '@/lib/schemas/market-data'
import { MoreMenu } from '@/ui-lib/common/more-menu'
import { SectionBoundary } from '@/ui-lib/common/section-boundary'
import { ShareButton } from '@/ui-lib/common/share-button'

import { InstrumentForms, parseFormSearch } from './-instrument-forms'

// The parameter isn't called `symbol`, as the frame treats that one as a stock
export const Route = createFileRoute('/etfs/$etf')({
  validateSearch: parseFormSearch,
  beforeLoad: ({ params }) => {
    // eslint-disable-next-line @typescript-eslint/only-throw-error -- how the router expects it
    if (!symbolPattern.test(params.etf)) throw notFound()
  },
  head: ({ params }) => pageTitle(params.etf)(),
  component: EtfPage,
})

const share = (etf: Etf) => <ShareButton key={etf.symbol} title={shareTitle(etf)} isSmall />
const actions = (etf: Etf) => (
  <>
    <WatchButton instrument={etf} showText />
    <AlertButton instrument={etf} />
    <MoreMenu>
      <CompareButton instrument={etf} />
      <ThesisButton instrument={etf} />
    </MoreMenu>
  </>
)

function EtfPage() {
  const { etf } = Route.useParams()
  const search = Route.useSearch()
  return (
    <>
      <SectionBoundary errorTitle="Couldn't load this ETF" skeleton={<QuoteHeaderSkeleton />}>
        <EtfIntro symbol={etf} />
      </SectionBoundary>
      <InstrumentForms symbol={etf} {...search} />
    </>
  )
}

/** Like the page of a stock, with what is inside and what it costs instead of the fundamentals. */
function EtfIntro({ symbol }: { symbol: string }) {
  const etf = useEtfs(parseSymbol(symbol).market).find((item) => item.symbol === symbol)
  if (!etf) return <p>Tickwise doesn&apos;t cover the ETF {symbol}.</p>
  return (
    <div className="grid grid-cols-1 gap-4">
      <QuoteHeader instrument={etf} nameAction={share} action={actions} />
      <HorizonLens hasFundamentals={false} />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_21rem] xl:grid-rows-[auto_1fr] xl:items-start">
        <FundChartPanel symbol={symbol} />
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
      <InstrumentNews instrument={etf} />
    </div>
  )
}
