import { Skeleton } from '@/ui-lib/primitives/skeleton'
import { cn } from '@/ui-lib/utils'

import { coveredTypes, type CoveredType } from '@/lib/market/instruments'

import { digestHeight, FEWEST_FOR_VARIETY, headingHeight, rowHeight, varietyHeight } from './layout'

/** How many are watched of each type */
type Counts = Partial<Record<CoveredType, number>>

export function WatchlistSkeleton({ counts = { stock: 3 } }: { counts?: Counts }) {
  return (
    <div>
      <div className={cn('grid border-b px-4 py-3', digestHeight)}>
        <Skeleton />
      </div>
      <div className="divide-y">
        {coveredTypes.map((type) => {
          const count = counts[type] ?? 0
          return (
            count > 0 && (
              <div key={type} className="divide-y">
                <div className={headingHeight} />
                {Array.from({ length: count }, (_, i) => (
                  <div key={i} className={cn('flex items-center justify-between px-4', rowHeight)}>
                    <Skeleton className="h-12 w-40" />
                    <Skeleton className="h-9 w-32" />
                  </div>
                ))}
                {type === 'stock' && count >= FEWEST_FOR_VARIETY && (
                  <div className={cn('grid px-4 py-3', varietyHeight)}>
                    <Skeleton />
                  </div>
                )}
              </div>
            )
          )
        })}
      </div>
    </div>
  )
}
