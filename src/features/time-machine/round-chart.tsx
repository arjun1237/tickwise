import { useCallback, useMemo, useState } from 'react'

import { formatPrice, formatRatio } from '@/lib/format/numbers'
import { formatAxisTime, formatCandleTime, type AxisUnit } from '@/lib/format/times'
import { spanDays, type Span } from '@/lib/practice/round'
import type { Candle, Market } from '@/lib/schemas/market-data'
import { useChartColors } from '@/ui-lib/charts/colors'
import { TimeChart, type ChartSeries } from '@/ui-lib/charts/time-chart'
import { Change } from '@/ui-lib/common/change'

import { CHART_HEIGHT } from './layout'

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
}) {
  const colors = useChartColors()
  const [hovered, setHovered] = useState<number | null>(null)
  const { ahead, shown: past } = spanDays[span]
  const start = candles[at]!.close
  const scale = isMystery ? START / start : 1

  const format = useCallback(
    (price: number) => (isMystery ? formatRatio(price) : formatPrice(price, market)),
    [isMystery, market],
  )

  const series = useMemo(() => {
    const visible = candles.slice(at - past + 1, at + 1 + shown)
    const base = {
      id: 'price',
      pane: 0,
      format,
      showLast: true,
      levels: [{ value: start * scale, colour: colors.accent }],
    }
    const price: ChartSeries =
      span === 'year'
        ? {
            ...base,
            kind: 'line', // Hundreds of candles would be too thin to see
            colour: colors.accent,
            data: visible.map(({ time, close }) => ({ time, value: close * scale })),
          }
        : {
            ...base,
            kind: 'candles',
            up: colors.up,
            down: colors.down,
            data: visible.map(({ time, open, high, low, close }) => ({
              time,
              open: open * scale,
              high: high * scale,
              low: low * scale,
              close: close * scale,
            })),
          }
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
    return [price, future]
  }, [ahead, at, candles, colors, format, past, scale, shown, span, start])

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
        {index === at && shown === 0 && (
          <span className="text-muted-foreground">The space on the right is still hidden.</span>
        )}
        {index !== at && (
          <span>
            <Change ratio={close / start - 1} /> from the day of the call
          </span>
        )}
      </p>
      <TimeChart
        label={`Price chart of the ${past} trading days up to the call${shown > 0 ? `, and ${shown} after it` : '. What came after is hidden'}. The clues describe it in words.`}
        series={series}
        height={CHART_HEIGHT}
        paneHeights={[1]}
        viewKey={`${candles[at]!.time} ${span}`}
        fitWithSpace={4}
        formatAxisTime={formatAxis}
        formatTime={formatTime}
        onHover={setHovered}
      />
    </div>
  )
}
