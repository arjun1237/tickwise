import { useCallback, useMemo, useState, type Ref } from 'react'

import { useDailyCandlesIfAny, useLiveCandles } from '@/data/queries/candles'
import { useEventSources } from '@/data/queries/events'
import { useBuyZone } from '@/data/queries/outlook'
import { useAlertsIfAny } from '@/data/storage/alerts'
import type { DrawingTool } from '@/lib/drawing'
import { formatCount, formatPrice } from '@/lib/format/numbers'
import { formatAxisTime, formatCandleTime, type AxisUnit } from '@/lib/format/times'
import { explain } from '@/lib/glossary'
import { indicators, isAvailable } from '@/lib/indicators/catalogue'
import { placeInPanes, plot, pricePlot, type Plot } from '@/lib/indicators/plots'
import { isIntraday } from '@/lib/market/candles'
import { dayMoves, eventsByDay, marksByCandle } from '@/lib/market/day-events'
import { parseSymbol } from '@/lib/market/symbols'
import type { ChartSetup, Horizon } from '@/lib/schemas/chart'
import type { Candle, Market, Timeframe } from '@/lib/schemas/market-data'
import { signalRules } from '@/lib/signals/rules'
import type { Zone } from '@/lib/signals/trades'
import { useChartStore } from '@/stores/chart'
import { drawingsOn, useDrawings } from '@/stores/drawings'
import { useChartColors, type ChartColors } from '@/ui-lib/charts/colors'
import { PlotLegend } from '@/ui-lib/charts/plot-legend'
import { TimeChart, type ChartSeries, type Mark } from '@/ui-lib/charts/time-chart'
import type { ChartControls } from '@/ui-lib/charts/zoom-buttons'
import { Change } from '@/ui-lib/common/change'
import { HelpTip } from '@/ui-lib/common/help-tip'

import { drawingKey } from './drawing-key'
import { eventMarks } from './event-marks'
import { chartHeight, paneHeights } from './heights'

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

export default function PriceChart({
  symbol,
  timeframe,
  setup,
  horizon,
  tool,
  controls,
  day,
  onDayChange,
}: {
  symbol: string
  timeframe: Timeframe
  setup: ChartSetup
  /** Whose buy zone to show */
  horizon: Horizon
  tool: DrawingTool | null
  controls: Ref<ChartControls>
  /** The day the user looks at, to mark it. Null for the latest one. */
  day: number | null
  onDayChange: (day: number) => void
}) {
  const drawingsKey = drawingKey(symbol, timeframe)
  const strokes = useDrawings(drawingsOn(drawingsKey))
  const ink = useDrawings((state) => state.ink)
  const alerts = useAlertsIfAny()
  const addStroke = useDrawings((state) => state.add)
  const zone = useBuyZone(symbol, horizon)
  const candles = useLiveCandles(symbol, timeframe)
  const colors = useChartColors()
  const { marks, dayAt } = useMarks(symbol, timeframe, candles, day, colors)
  const [hovered, setHovered] = useState<number | null>(null)
  const { market, ticker } = parseSymbol(symbol)
  const { type, indicators: chosen } = setup

  const plots = useMemo(
    () =>
      chosen
        .filter((id) => isAvailable(id, timeframe))
        .map((id) => plot(id, candles, market, colors)),
    [candles, chosen, colors, market, timeframe],
  )

  const series = useMemo(() => {
    const volume: ChartSeries = {
      id: 'volume',
      kind: 'histogram',
      pane: 1,
      title: 'Volume',
      showLast: true,
      format: (value) => formatCount(value, market),
      colour: colors.up,
      data: candles.map(({ time, open, close, volume: value }) => ({
        time,
        value,
        colour: close < open ? colors.down : colors.up,
      })),
    }
    const drawn = placeInPanes(plots, 2)
    const plain: ChartSeries = pricePlot(candles, type, colors, (value) =>
      formatPrice(value, market),
    )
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
    return [{ ...(zone ? withZone(price, zone, colors, fit) : price), marks }, volume, ...drawn]
  }, [alerts, symbol, candles, colors, horizon, market, marks, plots, timeframe, type, zone])

  const axisTime = useCallback(
    (time: number, unit: AxisUnit) => formatAxisTime(time, unit, market),
    [market],
  )
  const candleTime = useCallback(
    (time: number) => formatCandleTime(time, timeframe, market),
    [market, timeframe],
  )

  const last = candles.length - 1
  const found = hovered === null ? -1 : candles.findLastIndex(({ time }) => time === hovered)
  const index = found === -1 ? last : found
  if (last < 0) return <p className="p-4 text-sm">There are no prices for {ticker} yet.</p>

  return (
    <>
      <Legend candles={candles} index={index} market={market} timeframe={timeframe} plots={plots} />
      <TimeChart
        label={`Price chart of ${ticker}, ${candles.length} candles up to ${candleTime(candles[last]!.time)}. The latest values are listed above it.${zone ? ` It marks the buy zone from ${formatPrice(zone.bottom, market)} to ${formatPrice(zone.top, market)}.` : ''}`}
        series={series}
        height={chartHeight(setup)}
        paneHeights={paneHeights(setup)}
        viewKey={`${symbol} ${timeframe}`}
        formatAxisTime={axisTime}
        formatTime={candleTime}
        onHover={setHovered}
        onPick={(time) => {
          const picked = dayAt(time)
          if (picked !== undefined) onDayChange(picked)
        }}
        controls={controls}
        drawing={{
          strokes,
          ink,
          tool,
          onDraw: (stroke) => addStroke(drawingsKey, stroke),
        }}
      />
    </>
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

/** Values of the candle under the pointer, or of the latest one. */
function Legend({
  candles,
  index,
  market,
  timeframe,
  plots,
}: {
  candles: Candle[]
  index: number
  market: Market
  timeframe: Timeframe
  plots: Plot[]
}) {
  const candle = candles[index]!
  const previous = candles[index - 1]
  const values = [
    ['Open', formatPrice(candle.open, market)],
    ['High', formatPrice(candle.high, market)],
    ['Low', formatPrice(candle.low, market)],
    ['Close', formatPrice(candle.close, market)],
    ['Volume', formatCount(candle.volume, market)],
  ]
  return (
    <div className="grid min-h-12 content-start gap-1 text-xs">
      <dl className="flex flex-wrap gap-x-3 gap-y-0.5">
        <div>
          <dt className="sr-only">Candle</dt>
          <dd className="text-muted-foreground">
            {formatCandleTime(candle.time, timeframe, market)}
          </dd>
        </div>
        {values.map(([name, value]) => (
          <div key={name} className="flex gap-1">
            <dt className="text-muted-foreground">{name}</dt>
            <dd className="font-mono">{value}</dd>
          </div>
        ))}
        <HelpTip terms={explain('ohlc', 'volume')} />
        {previous && (
          <div>
            <dt className="sr-only">Change from the candle before</dt>
            <dd>
              <Change ratio={candle.close / previous.close - 1} />
            </dd>
          </div>
        )}
      </dl>
      {plots.length > 0 && (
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
      )}
    </div>
  )
}
