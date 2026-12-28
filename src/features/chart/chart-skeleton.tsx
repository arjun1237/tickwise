import type { ChartSetup } from '@/lib/schemas/chart'
import { Skeleton } from '@/ui-lib/primitives/skeleton'

import { chartHeight } from './heights'

export function ChartSkeleton({ setup, hasVolume }: { setup: ChartSetup; hasVolume: boolean }) {
  return (
    <div className="grid gap-2">
      <Skeleton className="h-12" />
      <Skeleton style={{ height: chartHeight(setup, hasVolume) }} />
    </div>
  )
}
