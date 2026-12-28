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

import { areEtfs, areTrusts, type Compared } from './compared'
import { CHART_HEIGHT, performanceLayout, summaryHeight, tableHeight } from './performance-layout'

// Brings in Lightweight Charts, so it loads after the page
const PerformanceChart = lazy(() => import('./performance-chart'))

const ranges = performanceRanges.map((value) => ({ value, label: value }))

/** How much each one rose or fell since the same day. */
export function PerformancePanel({
  compared,
  range,
  shownRange,
  onRangeChange,
  withDividends,
  showsDividends,
  onDividendsChange,
}: {
  compared: Compared[]
  range: PerformanceRange
  /** Behind `range` while the prices for a longer one load */
  shownRange: PerformanceRange
  onRangeChange: (range: PerformanceRange) => void
  withDividends: boolean
  /** Behind `withDividends` while the dividends or payouts load */
  showsDividends: boolean
  onDividendsChange: (withDividends: boolean) => void
}) {
  const isChanging = range !== shownRange || withDividends !== showsDividends
  // There is no data on what funds pay out
  const isEtfs = areEtfs(compared)
  const isTrusts = areTrusts(compared)
  const paid = isTrusts ? 'payouts' : 'dividends'
  return (
    <Panel
      title="Performance"
      note="Change since the same day"
      help={
        <HelpTip
          terms={explain(
            'sinceSameDay',
            ...(isEtfs ? [] : ([isTrusts ? 'withPayouts' : 'withDividends'] as const)),
            'worstFall',
          )}
        />
      }
    >
      <div className="grid grid-cols-1 gap-3 p-4">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <Segmented
            label="Time range"
            tone="neutral"
            options={ranges}
            value={range}
            onChange={onRangeChange}
          />
          {!isEtfs && (
            <label className="flex min-h-8 items-center gap-2 text-sm">
              <input
                type="checkbox"
                className="size-4 accent-primary"
                checked={withDividends}
                onChange={({ target }) => onDividendsChange(target.checked)}
              />
              Include {paid}
            </label>
          )}
        </div>
        <SectionBoundary
          errorTitle={`Couldn't load the prices${showsDividends ? ` and ${paid}` : ''}`}
          skeleton={
            <PerformanceSkeleton
              count={compared.length}
              hasNote={isEtfs || isTrusts || showsDividends}
            />
          }
          resetKey={`${compared.map(({ instrument }) => instrument.symbol).join()} ${shownRange} ${showsDividends}`}
        >
          <div
            aria-busy={isChanging}
            className={cn('transition-opacity', isChanging && 'opacity-50')}
          >
            <PerformanceChart
              compared={compared}
              range={shownRange}
              withDividends={showsDividends}
            />
          </div>
        </SectionBoundary>
      </div>
    </Panel>
  )
}

function PerformanceSkeleton({ count, hasNote }: { count: number; hasNote: boolean }) {
  const level = usePreferences((state) => state.level)
  return (
    <div className="grid grid-cols-1 gap-3">
      <div className={performanceLayout}>
        <Skeleton style={{ height: CHART_HEIGHT }} />
        <Skeleton style={{ height: tableHeight(count) }} />
      </div>
      {level === 'beginner' && count > 1 && <Skeleton className={summaryHeight} />}
      {hasNote && <Skeleton className="h-[3rem] sm:h-[1rem]" />}
    </div>
  )
}
