import { usePreferences } from '@/stores/preferences'
import { Skeleton } from '@/ui-lib/primitives/skeleton'

import { answerHeight, columns, comparisonHeight, controlsHeight } from './layout'

export function WhatIfSkeleton() {
  const level = usePreferences((state) => state.level)
  return (
    <div className="grid gap-6 p-4">
      <div className={columns}>
        <Skeleton className={answerHeight} />
        <Skeleton className={comparisonHeight} />
      </div>
      <div className={columns}>
        <Skeleton className={controlsHeight[level]} />
        <Skeleton className={controlsHeight[level]} />
      </div>
      <Skeleton className="h-12 sm:h-4" />
    </div>
  )
}
