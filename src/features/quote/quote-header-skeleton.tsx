import { Skeleton } from '@/ui-lib/primitives/skeleton'

import { layout } from './layout'
import { RangeBarSkeleton } from './range-bar'

// Text placeholders have heights in rem, because spacing is tighter on pages but text isn't smaller

/** For while the stock itself is still unknown. */
export function QuoteHeaderSkeleton({ hasFewActions = false }: { hasFewActions?: boolean }) {
  return (
    <div className={layout.header}>
      <div className={layout.identity}>
        <Skeleton className="h-[1.5rem] w-48" />
        <Skeleton className="h-[2.25rem] w-72 max-w-full" />
      </div>
      <QuoteSkeleton />
      {/* More than two buttons take two lines on phones */}
      <Skeleton className={`${layout.actions} w-72 ${hasFewActions ? 'h-9' : 'h-20 sm:h-9'}`} />
    </div>
  )
}

/** For while only the prices are missing. */
export function QuoteSkeleton() {
  return (
    <>
      <div className={layout.price}>
        <Skeleton className="h-[2.5rem] w-52" />
        <Skeleton className="h-[1.75rem] w-60" />
        <Skeleton className="h-[1rem] w-56" />
      </div>
      <div className={layout.ranges}>
        <RangeBarSkeleton />
        <RangeBarSkeleton />
      </div>
    </>
  )
}
