import { usePreferences } from '@/stores/preferences'
import { Skeleton } from '@/ui-lib/primitives/skeleton'
import { cn } from '@/ui-lib/utils'

import { answerHeight, columns, comparisonHeight, skeletonHeights } from './layout'

export function WhatIfSkeleton() {
  const level = usePreferences((state) => state.level)
  return (
    <div className="grid gap-6 p-4">
      <div className={columns}>
        <Skeleton className={answerHeight} />
        <Skeleton className={comparisonHeight} />
      </div>
      <div className={cn(columns, 'border-t pt-5')}>
        <Skeleton className={skeletonHeights[level].controls} />
        <Skeleton className={skeletonHeights[level].outcome} />
      </div>
      <Skeleton className="h-16 sm:h-4" />
    </div>
  )
}
