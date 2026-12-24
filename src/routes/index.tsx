import { createFileRoute } from '@tanstack/react-router'
import { useDeferredValue } from 'react'

import { pageTitle } from '@/app/page-title'
import {
  DayStory,
  MarketIndices,
  MarketMood,
  NearEdge,
  SectorHeatmap,
  SectorPeriods,
  TopMovers,
  UnusualToday,
} from '@/features/overview'
import { WatchButton } from '@/features/watchlist'
import { markets } from '@/lib/market/markets'
import type { Stock } from '@/lib/schemas/market-data'
import { usePreferences } from '@/stores/preferences'

export const Route = createFileRoute('/')({
  head: pageTitle('Markets'),
  component: MarketsPage,
})

const watchButton = (stock: Stock) => <WatchButton stock={stock} />

function MarketsPage() {
  // Deferred, so the old market stays visible until the new one has loaded
  const market = useDeferredValue(usePreferences((state) => state.market))
  return (
    <div className="grid grid-cols-1 gap-4">
      <h1 className="text-2xl font-bold tracking-tight">{markets[market].name}</h1>
      <div className="grid gap-4 lg:grid-cols-[3fr_1fr]">
        <MarketIndices market={market} />
        <MarketMood market={market} />
      </div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_21rem]">
        <DayStory market={market} />
        {/* Beside the story and as tall as it, where the story keeps enough room */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1 xl:grid-rows-2">
          <TopMovers market={market} list="gainers" action={watchButton} />
          <TopMovers market={market} list="losers" action={watchButton} />
        </div>
      </div>
      <UnusualToday market={market} />
      <SectorHeatmap market={market} />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_21rem]">
        <SectorPeriods market={market} />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1 xl:grid-rows-2">
          <NearEdge market={market} side="high" action={watchButton} />
          <NearEdge market={market} side="low" action={watchButton} />
        </div>
      </div>
    </div>
  )
}
