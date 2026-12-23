import { lazy } from 'react'

import { HEAT_LIMIT } from '@/lib/color'
import type { Market } from '@/lib/schemas/market-data'
import { Panel } from '@/ui-lib/common/panel'
import { SectionBoundary } from '@/ui-lib/common/section-boundary'
import { Skeleton } from '@/ui-lib/primitives/skeleton'

// Brings in ECharts, so it loads after the page
const HeatmapChart = lazy(() => import('./heatmap-chart'))

/** Every stock as a box, grouped by sector. */
export function SectorHeatmap({ market, className }: { market: Market; className?: string }) {
  return (
    <Panel
      title="Sector heatmap"
      note={`Size: company value. Colour: today's move, strongest at ±${HEAT_LIMIT * 100}%.`}
      className={className}
    >
      <div className="relative m-2 min-h-112 flex-1">
        <SectionBoundary
          errorTitle="Couldn't load the heatmap"
          skeleton={<Skeleton className="absolute inset-0" />}
          resetKey={market}
        >
          <HeatmapChart market={market} />
        </SectionBoundary>
      </div>
    </Panel>
  )
}
