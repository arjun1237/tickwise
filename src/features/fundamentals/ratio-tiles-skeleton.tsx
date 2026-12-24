import { usePreferences } from '@/stores/preferences'
import { Skeleton } from '@/ui-lib/primitives/skeleton'

import { sectorNote, tileGrid, tileHeight } from './tile-layout'

export function RatioTilesSkeleton() {
  const level = usePreferences((state) => state.level)
  return (
    <div className="grid gap-3">
      <div className={tileGrid}>
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className={`rounded-xl ${tileHeight[level]}`} />
        ))}
      </div>
      <Skeleton className={sectorNote} />
    </div>
  )
}
