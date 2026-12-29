import { createFileRoute, notFound } from '@tanstack/react-router'

import { pageTitle, shareTitle } from '@/app/page-title'
import { useTrusts } from '@/data/queries/instruments'
import { AlertButton } from '@/features/alerts'
import { FundChartPanel, ReadingsPanel } from '@/features/chart'
import { CompareButton } from '@/features/compare'
import { HorizonLens } from '@/features/horizon'
import { InstrumentNews } from '@/features/news'
import { QuoteHeader, QuoteHeaderSkeleton } from '@/features/quote'
import { FomoCheck, RiskCheck } from '@/features/reality-check'
import { BuyZonePanel, ReceiptPanel } from '@/features/signals'
import { ThesisButton } from '@/features/thesis'
import { HoldingsPanel, PayoutPanel } from '@/features/trusts'
import { WatchButton } from '@/features/watchlist'
import { trustNoun } from '@/lib/market/instruments'
import { parseSymbol, symbolPattern } from '@/lib/market/symbols'
import type { Trust } from '@/lib/schemas/market-data'
import { MoreMenu } from '@/ui-lib/common/more-menu'
import { SectionBoundary } from '@/ui-lib/common/section-boundary'
import { ShareButton } from '@/ui-lib/common/share-button'

import { InstrumentForms, parseFormSearch } from './-instrument-forms'

// The parameter isn't called `symbol`, as the frame treats that one as a stock
export const Route = createFileRoute('/trusts/$trust')({
  validateSearch: parseFormSearch,
  beforeLoad: ({ params }) => {
    // eslint-disable-next-line @typescript-eslint/only-throw-error -- how the router expects it
    if (!symbolPattern.test(params.trust)) throw notFound()
  },
  head: ({ params }) => pageTitle(params.trust)(),
  component: TrustPage,
})

const share = (trust: Trust) => <ShareButton key={trust.symbol} title={shareTitle(trust)} isSmall />
const actions = (trust: Trust) => (
  <>
    <WatchButton instrument={trust} showText />
    <AlertButton instrument={trust} />
    <MoreMenu>
      <CompareButton instrument={trust} />
      <ThesisButton instrument={trust} />
    </MoreMenu>
  </>
)

function TrustPage() {
  const { trust } = Route.useParams()
  const search = Route.useSearch()
  return (
    <>
      <SectionBoundary errorTitle="Couldn't load this trust" skeleton={<QuoteHeaderSkeleton />}>
        <TrustIntro symbol={trust} />
      </SectionBoundary>
      <InstrumentForms symbol={trust} {...search} />
    </>
  )
}

/** Like the page of an ETF, with what it pays and owns instead of what is inside and what it costs. */
function TrustIntro({ symbol }: { symbol: string }) {
  const trust = useTrusts(parseSymbol(symbol).market).find((item) => item.symbol === symbol)
  if (!trust) return <p>Tickwise doesn&apos;t cover the REIT or InvIT {symbol}.</p>
  const noun = trustNoun(trust)
  return (
    <div className="grid grid-cols-1 gap-4">
      <QuoteHeader instrument={trust} nameAction={share} action={actions} />
      <HorizonLens hasFundamentals={false} />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_21rem] xl:grid-rows-[auto_1fr] xl:items-start">
        <FundChartPanel symbol={symbol} />
        {/* Beside the chart and what follows it, or between them on narrower screens */}
        <div className="grid grid-cols-1 xl:row-span-2">
          <BuyZonePanel symbol={symbol} />
        </div>
        <ReadingsPanel symbol={symbol} />
      </div>
      <PayoutPanel trust={trust} />
      <HoldingsPanel trust={trust} />
      <ReceiptPanel symbol={symbol} noun={noun} />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <RiskCheck symbol={symbol} noun={noun} />
        <FomoCheck symbol={symbol} noun={noun} />
      </div>
      <InstrumentNews instrument={trust} />
    </div>
  )
}
