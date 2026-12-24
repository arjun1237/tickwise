import type { Market } from '@/lib/schemas/market-data'
import { usePreferences } from '@/stores/preferences'
import { Skeleton } from '@/ui-lib/primitives/skeleton'

import { holderGrid } from './holder-layout'

/** India reports four groups of owners, the US three. */
const groups = { IN: 4, US: 3 }

export function ShareholdingSkeleton({ market }: { market: Market }) {
  const level = usePreferences((state) => state.level)
  return (
    <div className="grid gap-3">
      {/* The heading takes two lines on phones */}
      <Skeleton className="h-[3rem] w-60 sm:h-[1.5rem]" />
      <div className={holderGrid}>
        {Array.from({ length: groups[market] }, (_, i) => (
          <Skeleton key={i} className={level === 'beginner' ? 'h-[4.875rem]' : 'h-[3.375rem]'} />
        ))}
      </div>
    </div>
  )
}
