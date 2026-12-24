import { lazy } from 'react'

import { explain } from '@/lib/glossary'
import { performanceRanges, type PerformanceRange } from '@/lib/market/performance'
import { usePreferences } from '@/stores/preferences'
import { HelpTip } from '@/ui-lib/common/help-tip'
import { Panel } from '@/ui-lib/common/panel'
import { SectionBoundary } from '@/ui-lib/common/section-boundary'
import { Segmented } from '@/ui-lib/common/segmented'
import { Skeleton } from '@/ui-lib/primitives/skeleton'
import { cn } from '@/ui-lib/utils'

import { marketsOf, type ComparedStock } from './compared'
import {
  CHART_HEIGHT,
  currencyNote,
  performanceLayout,
  summaryHeight,
  tableHeight,
} from './performance-layout'

// Brings in Lightweight Charts, so it loads after the page
const PerformanceChart = lazy(() => import('./performance-chart'))

const ranges = performanceRanges.map((value) => ({ value, label: value }))

/** How much each stock rose or fell since the same day. */
export function PerformancePanel({
  compared,
  range,
  shownRange,
  onRangeChange,
}: {
  compared: ComparedStock[]
  range: PerformanceRange
  /** Behind `range` while the prices for a longer one load */
  shownRange: PerformanceRange
  onRangeChange: (range: PerformanceRange) => void
}) {
  const isChanging = range !== shownRange
  return (
    <Panel
      title="Performance"
      note="Change since the same day"
      help={<HelpTip terms={explain('sinceSameDay', 'worstFall')} />}
    >
      <div className="grid grid-cols-1 gap-3 p-4">
        <Segmented
          label="Time range"
          tone="neutral"
          className="justify-self-start"
          options={ranges}
          value={range}
          onChange={onRangeChange}
        />
        <SectionBoundary
          errorTitle="Couldn't load the prices"
          skeleton={<PerformanceSkeleton compared={compared} />}
          resetKey={`${compared.map(({ stock }) => stock.symbol).join()} ${shownRange}`}
        >
          <div
            aria-busy={isChanging}
            className={cn('transition-opacity', isChanging && 'opacity-50')}
          >
            <PerformanceChart compared={compared} range={shownRange} />
          </div>
        </SectionBoundary>
      </div>
    </Panel>
  )
}

function PerformanceSkeleton({ compared }: { compared: ComparedStock[] }) {
  const count = compared.length
  const level = usePreferences((state) => state.level)
  return (
    <div className="grid grid-cols-1 gap-3">
      <div className={performanceLayout}>
        <Skeleton style={{ height: CHART_HEIGHT }} />
        <Skeleton style={{ height: tableHeight(count) }} />
      </div>
      {level === 'beginner' && count > 1 && <Skeleton className={summaryHeight} />}
      {marketsOf(compared).length > 1 && <Skeleton className={currencyNote} />}
    </div>
  )
}
