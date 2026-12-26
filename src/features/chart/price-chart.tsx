import { useCallback, useMemo, useState } from 'react'

import { useLiveCandles } from '@/data/queries/candles'
import { useBuyZone } from '@/data/queries/outlook'
import { formatCount, formatPrice } from '@/lib/format/numbers'
import { formatAxisTime, formatCandleTime, type AxisUnit } from '@/lib/format/times'
import { explain } from '@/lib/glossary'
import { indicators, isAvailable } from '@/lib/indicators/catalogue'
import { plot, type Plot } from '@/lib/indicators/plots'
import { heikinAshi } from '@/lib/market/candles'
import { parseSymbol } from '@/lib/market/symbols'
import type { ChartSetup, Horizon } from '@/lib/schemas/chart'
import type { Candle, Market, Timeframe } from '@/lib/schemas/market-data'
import { signalRules } from '@/lib/signals/rules'
import type { Zone } from '@/lib/signals/trades'
import { useChartColors, type ChartColors } from '@/ui-lib/charts/colors'
import { TimeChart, type ChartSeries } from '@/ui-lib/charts/time-chart'
import { Change } from '@/ui-lib/common/change'
import { HelpTip } from '@/ui-lib/common/help-tip'

import { chartHeight, paneHeights } from './heights'

function priceSeries(
  candles: Candle[],
  type: ChartSetup['type'],
  colors: ChartColors,
  format: (value: number) => string,
): ChartSeries {
  const base = { id: 'price', pane: 0, format }
  if (type === 'line') {
    const data = candles.map(({ time, close }) => ({ time, value: close }))
    return { ...base, kind: 'line', data, colour: colors.accent, showLast: true }
  }
  const candlesticks = { ...base, kind: 'candles', up: colors.up, down: colors.down } as const
  if (type === 'candles') return { ...candlesticks, data: candles, showLast: true }
  // Its candles are averages, so mark the real price instead of the last candle's
  const price = candles.at(-1)?.close
  return {
    ...candlesticks,
    data: heikinAshi(candles),
    levels: price === undefined ? [] : [{ value: price, colour: colors.accent, showOnAxis: true }],
  }
}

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
}: {
  symbol: string
  timeframe: Timeframe
  setup: ChartSetup
  /** Whose buy zone to show */
  horizon: Horizon
}) {
  const zone = useBuyZone(symbol, horizon)
  const candles = useLiveCandles(symbol, timeframe)
  const colors = useChartColors()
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
    let pane = 1
    const drawn = plots.flatMap(({ id, series: lines }) => {
      const target = indicators[id].hasPane ? ++pane : 0
      return lines.map((line): ChartSeries => ({ ...line, pane: target }))
    })
    const price = priceSeries(candles, type, colors, (value) => formatPrice(value, market))
    // On other timeframes the levels can be so far apart that the candles would look flat
    const fit = timeframe === signalRules[horizon].timeframe
    return [zone ? withZone(price, zone, colors, fit) : price, volume, ...drawn]
  }, [candles, colors, horizon, market, plots, timeframe, type, zone])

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
      />
    </>
  )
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
        <dl className="flex flex-wrap gap-x-4 gap-y-0.5">
          {plots.map(({ id, colour, dashed, describe }) => (
            <div key={id} className="flex items-center gap-1.5">
              <dt className="flex items-center gap-1.5 text-secondary-foreground">
                <span
                  aria-hidden
                  className="w-3.5 border-t-2"
                  style={{ borderColor: colour, borderStyle: dashed ? 'dashed' : 'solid' }}
                />
                {indicators[id].name}
              </dt>
              <dd className="flex items-center gap-1.5 font-mono">
                {describe(index)}
                <HelpTip terms={explain(indicators[id].term)} />
              </dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  )
}
