import type { Market } from '@/lib/schemas/market-data'
import { Skeleton } from '@/ui-lib/primitives/skeleton'

import { CHART_HEIGHT, dividendLayout } from './dividend-layout'
import { RatioTilesSkeleton } from './ratio-tiles-skeleton'
import { ShareholdingSkeleton } from './shareholding-skeleton'
import { DEFAULT_YEARS, ROW, TABLE_WIDTH } from './track-record'

export function FundamentalsSkeleton({ market }: { market: Market }) {
  return (
    <div className="grid grid-cols-1 gap-6 p-4">
      <RatioTilesSkeleton />
      <div className="grid gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Skeleton className="h-[1.5rem] w-60" />
          <Skeleton className="h-10 w-36" />
        </div>
        <div className="overflow-x-auto rounded-xl border">
          <Skeleton
            className={TABLE_WIDTH}
            style={{ height: `calc(${ROW} * ${DEFAULT_YEARS + 1})` }}
          />
        </div>
      </div>
      <div className="grid grid-cols-1 gap-3">
        <Skeleton className="h-[1.5rem] w-60" />
        <div className={dividendLayout}>
          {/* The chart with its frame and the line below it */}
          <Skeleton style={{ height: `${CHART_HEIGHT + 3.125}rem` }} />
          <Skeleton className="max-lg:h-[11.5rem]" />
        </div>
        <Skeleton className="h-[2rem] sm:h-[1rem]" />
      </div>
      <ShareholdingSkeleton market={market} />
    </div>
  )
}
