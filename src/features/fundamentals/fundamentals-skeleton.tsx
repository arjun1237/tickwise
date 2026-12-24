import type { Market } from '@/lib/schemas/market-data'
import { Skeleton } from '@/ui-lib/primitives/skeleton'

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
      <ShareholdingSkeleton market={market} />
    </div>
  )
}
