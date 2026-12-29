import { Skeleton } from '@/ui-lib/primitives/skeleton'
import { cn } from '@/ui-lib/utils'

import { panelHeight, tileRow, tileSize } from './layout'

export function BuyZoneSkeleton() {
  return (
    <div className={cn('grid content-start gap-4 p-4', panelHeight)}>
      <Skeleton className="h-14" />
      <div className={tileRow}>
        {Array.from({ length: 3 }, (_, i) => (
          <Skeleton key={i} className={tileSize} />
        ))}
      </div>
      <Skeleton className="h-24" />
    </div>
  )
}
