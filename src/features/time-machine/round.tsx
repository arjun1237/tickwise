import { useSuspenseQuery } from '@tanstack/react-query'
import { lazy, useMemo, useRef, useState, type ReactNode } from 'react'

import { usePastCandles } from '@/data/queries/practice'
import { stocksQuery } from '@/data/queries/stocks'
import { saveCall } from '@/data/storage/calls'
import type { DrawingTool, Stroke } from '@/lib/drawing'
import { marketDate } from '@/lib/market/sessions'
import {
  findClues,
  findOutcome,
  momentAt,
  momentOn,
  momentRange,
  spanDays,
  type Span,
} from '@/lib/practice/round'
import type { Call, Direction, Sureness } from '@/lib/practice/score'
import type { Market } from '@/lib/schemas/market-data'
import { usePracticeStore } from '@/stores/practice'
import { Button } from '@/ui-lib/primitives/button'
import { Skeleton } from '@/ui-lib/primitives/skeleton'
import { cn } from '@/ui-lib/utils'

import { CallForm } from './call-form'
import { ChartTools } from './chart-tools'
import { ClueTiles } from './clue-tiles'
import { chartHeight, cluesLayout, roundLayout, sideHeight } from './layout'
import { Result } from './result'
import { useReveal } from './use-reveal'

// Brings in Lightweight Charts, so it loads after the page
const RoundChart = lazy(() => import('./round-chart'))

export interface RoundSetup {
  /** New for each round */
  id: number
  span: Span
  /** Hides the name, the prices and the dates until the call, and counts for the score */
  isMystery: boolean
  /** From 0 up to 1, to draw a stock and a moment */
  stockDraw: number
  momentDraw: number
  /** Chosen by the user instead of drawn */
  symbol?: string
  date?: string
}

/** One chart from the past, the call and how it turned out. Needs a new key for each round. */
export function Round({
  market,
  setup,
  isLoading,
  search,
  indicatorMenu,
  onDateChange,
  onNext,
}: {
  market: Market
  setup: RoundSetup
  /** While the next round loads */
  isLoading: boolean
  /** Chooses another stock. Only for rounds that aren't a mystery. */
  search: ReactNode
  indicatorMenu: ReactNode
  /** Keeps the stock that is shown */
  onDateChange: (symbol: string, date: string) => void
  onNext: () => void
}) {
  const { span, isMystery, stockDraw, momentDraw, symbol, date } = setup
  const { data: stocks } = useSuspenseQuery(stocksQuery(market))
  const stock =
    stocks.find((option) => option.symbol === symbol) ??
    stocks[Math.floor(stockDraw * stocks.length)]!
  const candles = usePastCandles(stock.symbol)
  const [call, setCall] = useState<Call | null>(null)
  const [tool, setTool] = useState<DrawingTool | null>(null)
  const [strokes, setStrokes] = useState<Stroke[]>([])
  const chart = useRef<HTMLDivElement>(null)
  const [hasFailed, setFailed] = useState(false)
  const { ahead } = spanDays[span]
  const shown = useReveal(ahead, call !== null)

  const range = useMemo(() => momentRange(candles, span), [candles, span])
  const at = useMemo(() => {
    if (!range) return null
    return date ? momentOn(candles, range, date, market) : momentAt(range, momentDraw)
  }, [candles, date, market, momentDraw, range])
  const known = useMemo(
    () =>
      at === null
        ? null
        : { clues: findClues(candles, at, span), outcome: findOutcome(candles, at, span) },
    [at, candles, span],
  )

  if (!range || at === null || !known) {
    return (
      <div className="grid justify-items-start gap-3 text-sm">
        <p>This stock has too few past prices to practise on.</p>
        {isMystery ? (
          <Button variant="outline" onClick={onNext}>
            Next chart
          </Button>
        ) : (
          search
        )}
      </div>
    )
  }

  const { clues, outcome } = known
  const makeCall = (direction: Direction, sureness: Sureness) => {
    const { time } = candles[at]!
    const made = { symbol: stock.symbol, time, span, direction, sureness, change: outcome.change }
    setCall(made)
    // On a phone, the buttons can be so far down that the chart is out of view
    chart.current?.scrollIntoView({ block: 'nearest' })
    if (isMystery) saveCall(made).catch(() => setFailed(true))
  }
  const dateOf = (index: number) => marketDate(candles[index]!.time, market)
  const isNamed = !isMystery || call !== null

  return (
    <div className="grid grid-cols-1 gap-4">
      {!isMystery && (
        <div className="flex flex-wrap items-end gap-3">
          {search}
          <label className="flex items-center gap-2 text-sm">
            Date
            <input
              type="date"
              className="h-8 rounded-lg border bg-card px-2 text-base outline-none focus-visible:border-ring sm:text-sm"
              min={dateOf(range.first)}
              max={dateOf(range.last)}
              defaultValue={dateOf(at)}
              // Not on every key, as a year is out of range until its last digit
              onBlur={({ target }) => {
                if (target.value && target.value !== dateOf(at)) {
                  onDateChange(stock.symbol, target.value)
                }
              }}
            />
          </label>
        </div>
      )}
      <div className={roundLayout}>
        <div className="grid min-w-0 grid-cols-1 content-start gap-3">
          <h3 className="order-1 font-semibold">{isNamed ? stock.name : 'Mystery stock'}</h3>
          <div className="order-3 lg:order-2">
            <ChartTools
              span={span}
              indicatorMenu={indicatorMenu}
              tool={tool}
              onToolChange={setTool}
              strokes={strokes}
              onStrokesChange={setStrokes}
              hasHiddenDays={shown < ahead}
            />
          </div>
          {/* Beside the buttons on narrow screens, so the reveal is in view */}
          <div ref={chart} className="order-3 min-w-0 scroll-mt-9 lg:order-2">
            <RoundChart
              candles={candles}
              at={at}
              span={span}
              market={market}
              shown={shown}
              isMystery={isMystery}
              hasDates={isNamed}
              tool={tool}
              strokes={strokes}
              onDraw={(stroke) => setStrokes((drawn) => [...drawn, stroke])}
            />
          </div>
          <div className="order-2 lg:order-3">
            <ClueTiles clues={clues} span={span} />
          </div>
        </div>
        <div className={cn('flex flex-col rounded-lg border p-4', sideHeight)}>
          {!call ? (
            <CallForm span={span} isScored={isMystery} onCall={makeCall} />
          ) : shown < ahead ? (
            <p className="m-auto text-secondary-foreground">This is what happened…</p>
          ) : (
            <Result
              stock={stock}
              call={call}
              clues={clues}
              outcome={outcome}
              isScored={isMystery}
              hasFailed={hasFailed}
              isLoading={isLoading}
              onNext={onNext}
            />
          )}
        </div>
      </div>
    </div>
  )
}

export function RoundSkeleton() {
  const chosen = usePracticeStore((state) => state.indicators)
  return (
    <div className={roundLayout}>
      <div className="grid grid-cols-1 content-start gap-3">
        <Skeleton className="h-[1.5rem] w-40" />
        <Skeleton className="h-[7.1rem] sm:h-[4.95rem]" />
        <Skeleton style={{ height: chartHeight(chosen) + (chosen.length > 0 ? 40 : 20) }} />
        <div className={cluesLayout}>
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-[7.45rem] sm:h-[6rem]" />
          ))}
        </div>
      </div>
      <Skeleton className={sideHeight} />
    </div>
  )
}
