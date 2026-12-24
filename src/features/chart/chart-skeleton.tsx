import type { ChartSetup } from '@/lib/schemas/chart'
import { Skeleton } from '@/ui-lib/primitives/skeleton'

import { chartHeight } from './indicators'

export function ChartSkeleton({ setup }: { setup: ChartSetup }) {
  return (
    <div className="grid gap-2">
      <Skeleton className="h-12" />
      <Skeleton style={{ height: chartHeight(setup) }} />
    </div>
  )
}
