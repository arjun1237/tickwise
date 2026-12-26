import { useCallback, useMemo, useState } from 'react'

import { formatPrice, formatRatio } from '@/lib/format/numbers'
import { formatAxisTime, formatCandleTime, type AxisUnit } from '@/lib/format/times'
import { explain } from '@/lib/glossary'
import { indicators } from '@/lib/indicators/catalogue'
import { placeInPanes, plot, pricePlot } from '@/lib/indicators/plots'
import { spanDays, type Span } from '@/lib/practice/round'
import type { Candle, Market } from '@/lib/schemas/market-data'
import { usePracticeStore } from '@/stores/practice'
import { useChartColors } from '@/ui-lib/charts/colors'
import { PlotLegend } from '@/ui-lib/charts/plot-legend'
import type { DrawingTool, Stroke } from '@/ui-lib/charts/strokes'
import { TimeChart, type ChartSeries } from '@/ui-lib/charts/time-chart'
import { Change } from '@/ui-lib/common/change'

import { chartHeight, paneHeights } from './layout'

/** What the price of a mystery stock is on the day of the call. Its real price could give it away. */
const START = 100

/** The past up to the call, an empty space for the hidden future, and as much of it as is shown. */
export default function RoundChart({
  candles,
  at,
  span,
  market,
  shown,
  isMystery,
  hasDates,
  tool,
  strokes,
  onDraw,
}: {
  candles: Candle[]
  /** The candle on which the call is made */
  at: number
  span: Span
  market: Market
  /** How many days of the future to draw */
  shown: number
  /** Shows prices as if the stock cost 100 */
  isMystery: boolean
  /** Whether the dates may be seen */
  hasDates: boolean
  tool: DrawingTool | null
  strokes: Stroke[]
  onDraw: (stroke: Stroke) => void
}) {
  const type = usePracticeStore((state) => state.types[span])
  const chosen = usePracticeStore((state) => state.indicators)
  const colors = useChartColors()
  const [hovered, setHovered] = useState<number | null>(null)
  const { ahead, shown: past } = spanDays[span]
  const start = candles[at]!.close
  const scale = isMystery ? START / start : 1

  const format = useCallback(
    (price: number) => (isMystery ? formatRatio(price) : formatPrice(price, market)),
    [isMystery, market],
  )

  // Everything is worked out from these, so nothing on the chart can hint at the hidden days
  const known = useMemo(
    () =>
      candles.slice(0, at + 1 + shown).map((candle) => ({
        ...candle,
        open: candle.open * scale,
        high: candle.high * scale,
        low: candle.low * scale,
        close: candle.close * scale,
      })),
    [at, candles, scale, shown],
  )
  const plots = useMemo(
    () => chosen.map((id) => plot(id, known, market, colors)),
    [chosen, colors, known, market],
  )

  const series = useMemo(() => {
    const first = at - past + 1
    const whole = pricePlot(known, type, colors, format)
    const levels = [
      ...('levels' in whole ? whole.levels : []),
      { value: start * scale, colour: colors.accent },
    ]
    // Cut only now, as averages need the days before the chart begins
    const price: ChartSeries =
      whole.kind === 'line'
        ? { ...whole, levels, data: whole.data.slice(first) }
        : { ...whole, levels, data: whole.data.slice(first) }
    const lines = placeInPanes(plots, 1).map((line): ChartSeries => ({
      ...line,
      title: undefined, // Would cover the last days. The legend has the names.
      data: line.data.slice(first),
    }))
    // Carries the price of the call forward, which also keeps the space for the days to come
    const future: ChartSeries = {
      id: 'future',
      kind: 'line',
      pane: 0,
      format,
      colour: colors.text,
      width: 1,
      dashed: true,
      data: candles.slice(at, at + 1 + ahead).map(({ time }) => ({ time, value: start * scale })),
    }
    return [price, future, ...lines]
  }, [ahead, at, candles, colors, format, known, past, plots, scale, start, type])

  const daysFromCall = useCallback(
    (time: number) => {
      const days = candles.findIndex((candle) => candle.time === time) - at
      if (days === 0) return 'Day of the call'
      const count = Math.abs(days)
      return `${count} trading ${count === 1 ? 'day' : 'days'} ${days < 0 ? 'before' : 'after'}`
    },
    [at, candles],
  )
  const formatTime = useCallback(
    (time: number) => (hasDates ? formatCandleTime(time, '1D', market) : daysFromCall(time)),
    [daysFromCall, hasDates, market],
  )
  const formatAxis = useCallback(
    (time: number, unit: AxisUnit) => (hasDates ? formatAxisTime(time, unit, market) : ''),
    [hasDates, market],
  )

  const found = hovered === null ? -1 : candles.findIndex(({ time }) => time === hovered)
  const index = found === -1 || found > at + shown ? at + shown : found
  const { close, time } = candles[index]!
  return (
    <div className="grid grid-cols-1 gap-1">
      <p className="flex min-h-8 flex-wrap items-center gap-x-3 text-xs sm:min-h-4">
        <span className="text-muted-foreground">{formatTime(time)}</span>
        <span className="font-mono">{format(close * scale)}</span>
        {tool ? (
          <span className="text-muted-foreground">
            Drag on the chart to draw{shown === 0 && ', also into the hidden space on the right'}.
            {' Press the button again to stop.'}
          </span>
        ) : (
          index === at &&
          shown === 0 && (
            <span className="text-muted-foreground">The space on the right is still hidden.</span>
          )
        )}
        {index !== at && (
          <span>
            <Change ratio={close / start - 1} /> from the day of the call
          </span>
        )}
      </p>
      {plots.length > 0 && (
        <div className="text-xs">
          <PlotLegend
            items={plots.map(({ id, colour, dashed, describe }) => ({
              id,
              colour,
              dashed,
              name: indicators[id].name,
              value: describe(index),
              terms: explain(indicators[id].term),
            }))}
          />
        </div>
      )}
      <TimeChart
        label={`Price chart of the ${past} trading days up to the call${shown > 0 ? `, and ${shown} after it` : '. What came after is hidden'}. The clues describe it in words.`}
        series={series}
        height={chartHeight(chosen)}
        paneHeights={paneHeights(chosen)}
        viewKey={`${candles[at]!.time} ${span}`}
        fitWithSpace={4}
        formatAxisTime={formatAxis}
        formatTime={formatTime}
        onHover={setHovered}
        drawing={{ strokes, colour: colors.series5, tool, onDraw }}
      />
    </div>
  )
}
