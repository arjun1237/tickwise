import { CheckIcon, FlagIcon } from 'lucide-react'
import { lazy, useDeferredValue, useRef, useState } from 'react'

import type { DrawingTool } from '@/lib/drawing'
import { explain } from '@/lib/glossary'
import { isIntraday } from '@/lib/market/candles'
import { chartTypeNames } from '@/lib/indicators/catalogue'
import { chartTypeSchema, type ChartSetup } from '@/lib/schemas/chart'
import type { Timeframe } from '@/lib/schemas/market-data'
import { currentSetup, useChartStore } from '@/stores/chart'
import { drawingsOn, useDrawings } from '@/stores/drawings'
import { usePreferences } from '@/stores/preferences'
import { DrawingTools } from '@/ui-lib/charts/drawing-tools'
import { ZoomButtons, type ChartControls } from '@/ui-lib/charts/zoom-buttons'
import { HelpTip } from '@/ui-lib/common/help-tip'
import { Panel } from '@/ui-lib/common/panel'
import { SectionBoundary } from '@/ui-lib/common/section-boundary'
import { Segmented } from '@/ui-lib/common/segmented'
import { Button } from '@/ui-lib/primitives/button'
import { cn } from '@/ui-lib/utils'

import { ChartSkeleton } from './chart-skeleton'
import { drawingKey } from './drawing-key'
import { IndicatorMenu } from './indicator-menu'
import { LayoutMenu } from './layout-menu'

// Brings in Lightweight Charts, so it loads after the page
const StockChart = lazy(() => import('./stock-chart'))
const FundChart = lazy(() => import('./fund-chart'))
const IndexChart = lazy(() => import('./index-chart'))

const timeframes: { value: Timeframe; label: string }[] = [
  { value: '1m', label: '1m' },
  { value: '5m', label: '5m' },
  { value: '15m', label: '15m' },
  { value: '1h', label: '1H' },
  { value: '1D', label: '1D' },
  { value: '1W', label: '1W' },
  { value: '1M', label: '1M' },
]

const chartTypes = chartTypeSchema.options.map((value) => ({
  value,
  label: chartTypeNames[value],
}))

interface ChartPanelProps {
  symbol: string
  /** The day that `MovesPanel` explains. Null for the latest one. */
  day: number | null
  onDayChange: (day: number) => void
}

/** A stock's live price chart, with its timeframe, type, indicators and saved layouts. */
export const ChartPanel = ({ symbol, day, onDayChange }: ChartPanelProps) => (
  <LiveChart symbol={symbol} type="stock" explained={{ day, onDayChange }} />
)

/** The same for an ETF, a REIT or an InvIT, which have a buy zone but no events. */
export const FundChartPanel = ({ symbol }: { symbol: string }) => (
  <LiveChart symbol={symbol} type="fund" />
)

/** The same for an index, which has no volume, buy zone or events of its own. */
export const IndexChartPanel = ({ symbol }: { symbol: string }) => (
  <LiveChart symbol={symbol} type="index" />
)

function LiveChart({
  symbol,
  type,
  explained,
}: {
  symbol: string
  type: 'stock' | 'fund' | 'index'
  /** Only for a stock */
  explained?: Omit<ChartPanelProps, 'symbol'>
}) {
  // Nobody trades an index itself, so it has no volume and no buy zone
  const isTraded = type !== 'index'
  const setup = useChartStore(currentSetup)
  const horizon = useChartStore((state) => state.horizon)
  const changeSetup = useChartStore((state) => state.changeSetup)
  const showEvents = useChartStore((state) => state.showEvents)
  const toggleEvents = useChartStore((state) => state.toggleEvents)
  const level = usePreferences((state) => state.level)

  // Deferred, so the old chart stays visible until the new candles have loaded. The whole setup,
  // so the indicators of one horizon never appear on the candles of another.
  const shownSymbol = useDeferredValue(symbol)
  const shownSetup = useDeferredValue(setup)
  const shownHorizon = useDeferredValue(horizon)
  const isChanging = shownSymbol !== symbol || shownSetup.timeframe !== setup.timeframe

  const [tool, setTool] = useState<DrawingTool | null>(null)
  const controls = useRef<ChartControls>(null)
  const drawingsKey = drawingKey(shownSymbol, shownSetup.timeframe)
  const strokes = useDrawings(drawingsOn(drawingsKey))
  const replaceStrokes = useDrawings((state) => state.replace)
  const ink = useDrawings((state) => state.ink)
  const setInk = useDrawings((state) => state.setInk)

  const shown = { symbol: shownSymbol, setup: shownSetup, tool, controls }

  return (
    <Panel title={isTraded ? 'Price chart' : 'Index chart'}>
      <div className="grid grid-cols-1 gap-3 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5">
            <Segmented
              label="Timeframe"
              tone="neutral"
              options={timeframes}
              value={setup.timeframe}
              onChange={(timeframe) => changeSetup({ timeframe })}
            />
            <HelpTip terms={explain('timeframe')} />
          </div>
          <div className="flex items-center gap-1.5">
            <Segmented
              label="Chart type"
              tone="neutral"
              options={chartTypes}
              value={setup.type}
              onChange={(type) => changeSetup({ type })}
            />
            <HelpTip terms={explain('candle', 'line', 'heikinAshi')} />
          </div>
          <div className="flex items-center gap-2 sm:ml-auto">
            <HelpTip terms={explain('indicator')} />
            <IndicatorMenu
              chosen={setup.indicators}
              timeframe={setup.timeframe}
              hasVolume={isTraded}
              onChange={(indicators) => changeSetup({ indicators })}
            />
            <LayoutMenu setup={setup} onApply={changeSetup} />
          </div>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
          <div className="min-w-0 flex-1">
            <DrawingTools
              tool={tool}
              onToolChange={setTool}
              ink={ink}
              onInkChange={setInk}
              strokes={strokes}
              onStrokesChange={(next) => replaceStrokes(drawingsKey, next)}
              hint="Press and move to draw. You can still zoom with the wheel or the buttons. Choose Drag to move the chart."
            />
          </div>
          <div className="flex items-center gap-2">
            {explained && (
              <>
                <Button
                  variant="outline"
                  size="lg"
                  aria-pressed={showEvents}
                  // Several candles share a day there
                  disabled={isIntraday(setup.timeframe)}
                  onClick={toggleEvents}
                >
                  {showEvents ? <CheckIcon className="text-primary" /> : <FlagIcon />}
                  Events
                </Button>
                <HelpTip terms={explain('eventMarks')} />
              </>
            )}
            <ZoomButtons controls={controls} />
          </div>
        </div>
        <SectionBoundary
          errorTitle="Couldn't load the chart"
          skeleton={<ChartSkeleton setup={shownSetup} hasVolume={isTraded} />}
          resetKey={`${shownSymbol} ${shownSetup.timeframe}`}
        >
          <div
            aria-busy={isChanging}
            className={cn('grid grid-cols-1 gap-2 transition-opacity', isChanging && 'opacity-50')}
          >
            {explained ? (
              <StockChart {...shown} horizon={shownHorizon} {...explained} />
            ) : type === 'fund' ? (
              <FundChart {...shown} horizon={shownHorizon} />
            ) : (
              <IndexChart {...shown} />
            )}
          </div>
        </SectionBoundary>
        {level === 'beginner' && <ReadingHelp setup={setup} hasZone={isTraded} />}
      </div>
    </Panel>
  )
}

const candleLength: Record<Timeframe, string> = {
  '1m': 'one minute',
  '5m': '5 minutes',
  '15m': '15 minutes',
  '1h': 'one hour',
  '1D': 'one day',
  '1W': 'one week',
  '1M': 'one month',
}

function ReadingHelp({
  setup: { type, timeframe },
  hasZone,
}: {
  setup: ChartSetup
  hasZone: boolean
}) {
  const length = candleLength[timeframe]
  const help = {
    candles: `each candle covers ${length}. The thick part runs from the first to the last price, and the thin lines reach the highest and lowest. Green candles closed higher than they opened, red ones lower.`,
    line: `the line joins the last price of every ${length.replace(/^one /, '')}.`,
    'heikin-ashi': `each candle covers ${length} and is averaged with the one before, which makes trends easier to see. Its prices were never traded: read those from the line above the chart.`,
  }
  return (
    <p className="rounded-lg border bg-inset px-3 py-2.5 text-xs leading-relaxed text-secondary-foreground">
      <strong className="font-semibold text-primary">Reading this chart:</strong> {help[type]}
      {hasZone && ' When there is a buy zone, it is the shaded band.'}
    </p>
  )
}
