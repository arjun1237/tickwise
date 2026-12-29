import { Skeleton } from '@/ui-lib/primitives/skeleton'

import { sectorNote, tileGrid, tileHeight } from './tile-layout'

export function RatioTilesSkeleton() {
  return (
    <div className="grid gap-3">
      <div className={tileGrid}>
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className={`rounded-xl ${tileHeight}`} />
        ))}
      </div>
      <Skeleton className={sectorNote} />
    </div>
  )
}
