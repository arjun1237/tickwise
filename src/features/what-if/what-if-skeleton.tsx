import { Skeleton } from '@/ui-lib/primitives/skeleton'
import { cn } from '@/ui-lib/utils'

import { answerHeight, columns, comparisonHeight, skeletonHeights } from './layout'

export function WhatIfSkeleton() {
  return (
    <div className="grid gap-6 p-4">
      <div className={columns}>
        <Skeleton className={answerHeight} />
        <Skeleton className={comparisonHeight} />
      </div>
      <div className={cn(columns, 'border-t pt-5')}>
        <Skeleton className={skeletonHeights.controls} />
        <Skeleton className={skeletonHeights.outcome} />
      </div>
      <Skeleton className="h-[4rem] sm:h-[1rem]" />
    </div>
  )
}
