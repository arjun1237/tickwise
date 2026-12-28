import type { ScreenedType } from '@/lib/screener/filters'
import { ideasFor } from '@/lib/screener/ideas'
import { Skeleton } from '@/ui-lib/primitives/skeleton'
import { cn } from '@/ui-lib/utils'

import { columns, headingHeight, ideaColumns, rowHeight, skeletonRows } from './layout'

export function ScreenerSkeleton({ type, hasIdeas }: { type: ScreenedType; hasIdeas: boolean }) {
  return (
    <div className="grid grid-cols-1 gap-4">
      {hasIdeas && (
        <div className={ideaColumns[type]}>
          {ideasFor(type).map((id) => (
            <Skeleton key={id} className="h-24 rounded-xl" />
          ))}
        </div>
      )}
      <div className={columns}>
        <Skeleton className="h-44 rounded-xl" />
        <div className="rounded-xl border bg-card">
          <div className="h-[5.4rem] border-b" />
          <div className={cn('border-b', headingHeight)} />
          {Array.from({ length: skeletonRows[type] }, (_, i) => (
            <div
              key={i}
              className={cn(
                'flex items-center justify-between border-b px-4 last:border-b-0',
                rowHeight,
              )}
            >
              <Skeleton className="h-8 w-36" />
              <Skeleton className="h-8 w-28" />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
