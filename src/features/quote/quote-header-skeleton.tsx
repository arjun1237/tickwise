import { Skeleton } from '@/ui-lib/primitives/skeleton'

import { layout } from './layout'
import { RangeBarSkeleton } from './range-bar'

// Text placeholders have heights in rem, because spacing is tighter on pages but text isn't smaller

// As wide as the real buttons, so they take as many lines on every screen
const fewActions = ['w-[146.5px]', 'w-[94.7px]', 'w-[77.5px]'] // Watchlist, alert, share
const allActions = ['w-[146.5px]', 'w-[100px]', 'w-[126.5px]', 'w-[94.7px]', 'w-[77.5px]'] // With compare and thesis

/** For while the stock itself is still unknown. */
export function QuoteHeaderSkeleton({ hasFewActions = false }: { hasFewActions?: boolean }) {
  return (
    <div className={layout.header}>
      <div className={layout.identity}>
        <Skeleton className="h-[1.5rem] w-48" />
        <Skeleton className="h-[2.25rem] w-72 max-w-full" />
      </div>
      <QuoteSkeleton />
      <div className={layout.actions}>
        {(hasFewActions ? fewActions : allActions).map((width) => (
          <Skeleton key={width} className={`h-9 ${width}`} />
        ))}
      </div>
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
