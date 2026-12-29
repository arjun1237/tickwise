import { createFileRoute, notFound } from '@tanstack/react-router'

import { pageTitle, shareTitle } from '@/app/page-title'
import { useIndices } from '@/data/queries/instruments'
import { AlertButton } from '@/features/alerts'
import { IndexChartPanel, ReadingsPanel } from '@/features/chart'
import { IndexCompaniesPanel, IndexEtfsPanel, IndexMovePanel } from '@/features/indices'
import { InstrumentNews } from '@/features/news'
import { QuoteHeader, QuoteHeaderSkeleton } from '@/features/quote'
import { WatchButton } from '@/features/watchlist'
import { parseSymbol, symbolPattern } from '@/lib/market/symbols'
import type { MarketIndex } from '@/lib/schemas/market-data'
import { SectionBoundary } from '@/ui-lib/common/section-boundary'
import { ShareButton } from '@/ui-lib/common/share-button'

import { InstrumentForms, parseFormSearch } from './-instrument-forms'

// The parameter isn't called `symbol`, as the frame treats that one as a stock
export const Route = createFileRoute('/indices/$index')({
  validateSearch: parseFormSearch,
  beforeLoad: ({ params }) => {
    // eslint-disable-next-line @typescript-eslint/only-throw-error -- how the router expects it
    if (!symbolPattern.test(params.index)) throw notFound()
  },
  head: ({ params }) => pageTitle(params.index)(),
  component: IndexPage,
})

const share = (index: MarketIndex) => (
  <ShareButton key={index.symbol} title={shareTitle(index)} isSmall />
)
const actions = (index: MarketIndex) => (
  <>
    <WatchButton instrument={index} showText />
    <AlertButton instrument={index} />
  </>
)

function IndexPage() {
  const { index } = Route.useParams()
  const search = Route.useSearch()
  return (
    <>
      <SectionBoundary
        errorTitle="Couldn't load this index"
        skeleton={<QuoteHeaderSkeleton isIndex />}
      >
        <IndexIntro symbol={index} />
      </SectionBoundary>
      <InstrumentForms symbol={index} {...search} />
    </>
  )
}

/** Nobody can buy an index directly, so there is no buy zone, signal receipt or thesis here. */
function IndexIntro({ symbol }: { symbol: string }) {
  const index = useIndices(parseSymbol(symbol).market).find((item) => item.symbol === symbol)
  if (!index) return <p>Tickwise doesn&apos;t cover the index {symbol}.</p>
  return (
    <div className="grid grid-cols-1 gap-4">
      <QuoteHeader instrument={index} nameAction={share} action={actions} />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_21rem] xl:grid-rows-[auto_1fr] xl:items-start">
        <IndexChartPanel symbol={symbol} />
        {/* Beside the chart and what follows it, or between them on narrower screens */}
        <div className="grid grid-cols-1 xl:row-span-2">
          <IndexMovePanel index={index} />
        </div>
        <ReadingsPanel symbol={symbol} hasVolume={false} />
      </div>
      <IndexEtfsPanel index={index} />
      <IndexCompaniesPanel index={index} />
      <InstrumentNews instrument={index} />
    </div>
  )
}
