import { useCallback, useMemo } from 'react'

import { useDailyCandlesIfAny, useLiveCandles } from '@/data/queries/candles'
import { useEventSources } from '@/data/queries/events'
import { useBuyZone } from '@/data/queries/outlook'
import { useAlertsIfAny } from '@/data/storage/alerts'
import { formatPrice } from '@/lib/format/numbers'
import { isIntraday } from '@/lib/market/candles'
import { dayMoves, eventsByDay, marksByCandle } from '@/lib/market/day-events'
import { parseSymbol } from '@/lib/market/symbols'
import type { Horizon } from '@/lib/schemas/chart'
import type { Candle, Timeframe } from '@/lib/schemas/market-data'
import { signalRules } from '@/lib/signals/rules'
import type { Zone } from '@/lib/signals/trades'
import { useChartStore } from '@/stores/chart'
import { useChartColors, type ChartColors } from '@/ui-lib/charts/colors'
import type { ChartSeries, Mark } from '@/ui-lib/charts/time-chart'

import { eventMarks } from './event-marks'
import { PriceChart, type PriceChartProps } from './price-chart'

/** The buy zone as a band, with lines for its stop-loss and target. */
function withZone(price: ChartSeries, zone: Zone, colors: ChartColors, fit: boolean): ChartSeries {
  const { top, bottom, stop, target } = zone
  return {
    ...price,
    band: {
      from: bottom,
      to: top,
      colour: colors.accent,
      label: 'Buy zone',
      ...(fit && { fit: { low: stop, high: target } }),
    },
    levels: [
      ...(price.levels ?? []),
      { value: target, colour: colors.up, title: 'Target', showOnAxis: true },
      { value: stop, colour: colors.down, title: 'Stop-loss', showOnAxis: true },
    ],
  }
}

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
  const { market } = parseSymbol(symbol)
  const alerts = useAlertsIfAny()
  const zone = useBuyZone(symbol, horizon)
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
      // On other timeframes the levels can be so far apart that the candles would look flat
      const fit = timeframe === signalRules[horizon].timeframe
      return { ...(zone ? withZone(price, zone, colors, fit) : price), marks }
    },
    [alerts, colors, horizon, marks, symbol, timeframe, zone],
  )

  return (
    <PriceChart
      {...props}
      candles={candles}
      decorate={decorate}
      note={
        zone
          ? ` It marks the buy zone from ${formatPrice(zone.bottom, market)} to ${formatPrice(zone.top, market)}.`
          : ''
      }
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
