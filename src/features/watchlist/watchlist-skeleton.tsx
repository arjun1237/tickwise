import { Skeleton } from '@/ui-lib/primitives/skeleton'
import { cn } from '@/ui-lib/utils'

import { digestHeight, FEWEST_FOR_VARIETY, headingHeight, rowHeight, varietyHeight } from './layout'

export function WatchlistSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div>
      <div className={cn('grid border-b px-4 py-3', digestHeight)}>
        <Skeleton />
      </div>
      <div className={cn('border-b', headingHeight)} />
      {Array.from({ length: rows }, (_, i) => (
        <div
          key={i}
          className={cn(
            'flex items-center justify-between border-b px-4 last:border-b-0',
            rowHeight,
          )}
        >
          <Skeleton className="h-12 w-40" />
          <Skeleton className="h-9 w-32" />
        </div>
      ))}
      {rows >= FEWEST_FOR_VARIETY && (
        <div className={cn('grid px-4 py-3', varietyHeight)}>
          <Skeleton />
        </div>
      )}
    </div>
  )
}
