import { useCallback, useMemo } from 'react'

import { useDailyCandlesIfAny, useLiveCandles } from '@/data/queries/candles'
import { useEventSources } from '@/data/queries/events'
import { useAlertsIfAny } from '@/data/storage/alerts'
import { isIntraday } from '@/lib/market/candles'
import { dayMoves, eventsByDay, marksByCandle } from '@/lib/market/day-events'
import { parseSymbol } from '@/lib/market/symbols'
import type { Horizon } from '@/lib/schemas/chart'
import type { Candle, Timeframe } from '@/lib/schemas/market-data'
import { useChartStore } from '@/stores/chart'
import { useChartColors, type ChartColors } from '@/ui-lib/charts/colors'
import type { ChartSeries, Mark } from '@/ui-lib/charts/time-chart'

import { eventMarks } from './event-marks'
import { PriceChart, type PriceChartProps } from './price-chart'
import { useZone } from './use-zone'

/** The chart of a stock, with its buy zone, alerts and events. */
export default function StockChart({
  horizon,
  day,
  onDayChange,
  ...props
}: PriceChartProps & {
  /** Whose buy zone to show */
  horizon: Horizon
  /** The day the user looks at, to mark it. Null for the latest one. */
  day: number | null
  onDayChange: (day: number) => void
}) {
  const {
    symbol,
    setup: { timeframe },
  } = props
  const alerts = useAlertsIfAny()
  const { addZone, note } = useZone(symbol, horizon, timeframe)
  const candles = useLiveCandles(symbol, timeframe)
  const colors = useChartColors()
  const { marks, dayAt } = useMarks(symbol, timeframe, candles, day, colors)

  const decorate = useCallback(
    (plain: ChartSeries): ChartSeries => {
      const price: ChartSeries = {
        ...plain,
        levels: [
          ...(plain.levels ?? []),
          ...alerts.flatMap((alert) =>
            alert.symbol === symbol && alert.kind === 'price' && !alert.reached
              ? [{ value: alert.level, colour: colors.text, title: 'Alert', showOnAxis: true }]
              : [],
          ),
        ],
      }
      return { ...addZone(price), marks }
    },
    [addZone, alerts, colors, marks, symbol],
  )

  return (
    <PriceChart
      {...props}
      candles={candles}
      decorate={decorate}
      note={note}
      onPick={(time) => {
        const picked = dayAt(time)
        if (picked !== undefined) onDayChange(picked)
      }}
    />
  )
}

/** Signs for unusual days and what came out, and which day a click on a candle means. */
function useMarks(
  symbol: string,
  timeframe: Timeframe,
  candles: Candle[],
  day: number | null,
  colors: ChartColors,
) {
  const { market } = parseSymbol(symbol)
  const isShown = useChartStore((state) => state.showEvents) && !isIntraday(timeframe)
  const daily = useDailyCandlesIfAny(symbol)
  const { stories, years, dividends } = useEventSources(symbol)
  const days = useMemo(() => dayMoves(daily ?? []), [daily])
  const found = useMemo(
    () => marksByCandle(candles, days, eventsByDay(days, { stories, years, dividends }, market)),
    [candles, days, dividends, market, stories, years],
  )
  const marks = useMemo<Mark[]>(
    () => (isShown ? eventMarks(found, candles, day, colors) : []),
    [candles, colors, day, found, isShown],
  )
  const dayAt = (time: number) => {
    if (isIntraday(timeframe)) return undefined
    const next = candles.find((candle) => candle.time > time)?.time ?? Infinity
    const inside = days.filter((item) => item.time >= time && item.time < next)
    // In a longer candle, the day that moved furthest
    return inside.toSorted((a, b) => Math.abs(b.change) - Math.abs(a.change))[0]?.time
  }
  return { marks, dayAt }
}
