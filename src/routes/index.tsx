import { createFileRoute } from '@tanstack/react-router'
import { useDeferredValue } from 'react'

import { pageTitle } from '@/app/page-title'
import {
  DayStory,
  MarketIndices,
  MarketMood,
  NearEdges,
  SectorHeatmap,
  SectorPeriods,
  TopMovers,
  UnusualToday,
  WaysToInvest,
} from '@/features/overview'
import { WatchButton } from '@/features/watchlist'
import { markets } from '@/lib/market/markets'
import type { Stock } from '@/lib/schemas/market-data'
import { usePreferences } from '@/stores/preferences'
import { ChangingPage } from '@/ui-lib/common/changing-page'

export const Route = createFileRoute('/')({
  head: pageTitle('Markets'),
  component: MarketsPage,
})

const watchButton = (stock: Stock) => <WatchButton instrument={stock} />

function MarketsPage() {
  // Deferred, so the old market stays visible until the new one has loaded
  const chosen = usePreferences((state) => state.market)
  const market = useDeferredValue(chosen)
  return (
    <ChangingPage isChanging={chosen !== market} label={`Loading ${markets[chosen].name}…`}>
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
      {/* Right after the lists of movers, as it says what they leave out */}
      <UnusualToday market={market} />
      <WaysToInvest market={market} />
      <div className="flex flex-col gap-4 xl:flex-row">
        <SectorPeriods market={market} className="min-w-0 flex-1" />
        <NearEdges market={market} action={watchButton} className="xl:w-84" />
      </div>
      <SectorHeatmap market={market} />
    </ChangingPage>
  )
}
