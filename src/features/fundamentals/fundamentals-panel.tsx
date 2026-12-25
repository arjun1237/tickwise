import { useSuspenseQuery } from '@tanstack/react-query'
import { useDeferredValue } from 'react'

import { fundamentalsQuery } from '@/data/queries/fundamentals'
import type { Stock } from '@/lib/schemas/market-data'
import { Panel } from '@/ui-lib/common/panel'
import { SectionBoundary } from '@/ui-lib/common/section-boundary'
import { cn } from '@/ui-lib/utils'

import { DividendSection } from './dividend-section'
import { FundamentalsSkeleton } from './fundamentals-skeleton'
import { RatioTiles } from './ratio-tiles'
import { RatioTilesSkeleton } from './ratio-tiles-skeleton'
import { ShareholdingSection } from './shareholding-section'
import { TrackRecord } from './track-record'

/** How a company is doing: its ratios, yearly results and owners. */
export function FundamentalsPanel({ stock }: { stock: Stock }) {
  // Deferred, so the old figures stay visible until the new ones have loaded
  const shown = useDeferredValue(stock)
  const isChanging = shown.symbol !== stock.symbol
  return (
    <Panel title="Fundamentals" note="Compared with the stock's own history and its sector">
      <SectionBoundary
        errorTitle="Couldn't load the fundamentals"
        skeleton={<FundamentalsSkeleton market={shown.market} />}
        resetKey={shown.symbol}
      >
        <div
          aria-busy={isChanging}
          className={cn(
            'grid grid-cols-1 gap-6 p-4 transition-opacity',
            isChanging && 'opacity-50',
          )}
        >
          <Sections stock={shown} />
        </div>
      </SectionBoundary>
    </Panel>
  )
}

function Sections({ stock }: { stock: Stock }) {
  const { data } = useSuspenseQuery(fundamentalsQuery(stock.symbol))
  return (
    <>
      {/* The only part that needs the live price, so a failing price leaves the rest alone */}
      <SectionBoundary
        errorTitle="Couldn't load the ratios"
        skeleton={<RatioTilesSkeleton />}
        resetKey={stock.symbol}
      >
        <RatioTiles stock={stock} fundamentals={data} />
      </SectionBoundary>
      <TrackRecord years={data.years} market={stock.market} />
      <DividendSection stock={stock} years={data.years} />
      <ShareholdingSection quarters={data.shareholding} />
    </>
  )
}
