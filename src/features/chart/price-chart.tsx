import { useCallback, useMemo, useState, type Ref } from 'react'

import type { DrawingTool } from '@/lib/drawing'
import { formatCount, formatPrice } from '@/lib/format/numbers'
import { formatAxisTime, formatCandleTime, type AxisUnit } from '@/lib/format/times'
import { explain } from '@/lib/glossary'
import { indicators, isAvailable } from '@/lib/indicators/catalogue'
import { placeInPanes, plot, pricePlot, type Plot } from '@/lib/indicators/plots'
import { parseSymbol } from '@/lib/market/symbols'
import type { ChartSetup } from '@/lib/schemas/chart'
import type { Candle, Market, Timeframe } from '@/lib/schemas/market-data'
import { drawingsOn, useDrawings } from '@/stores/drawings'
import { useChartColors } from '@/ui-lib/charts/colors'
import { PlotLegend } from '@/ui-lib/charts/plot-legend'
import { TimeChart, type ChartSeries } from '@/ui-lib/charts/time-chart'
import type { ChartControls } from '@/ui-lib/charts/zoom-buttons'
import { Change } from '@/ui-lib/common/change'
import { HelpTip } from '@/ui-lib/common/help-tip'

import { drawingKey } from './drawing-key'
import { chartHeight, paneHeights } from './heights'

const unchanged = (price: ChartSeries) => price

export interface PriceChartProps {
  symbol: string
  setup: ChartSetup
  tool: DrawingTool | null
  controls: Ref<ChartControls>
}

/** Candles with their volume, indicators, drawings and legend. For anything with a price. */
export function PriceChart({
  symbol,
  setup,
  tool,
  controls,
  candles,
  format = formatPrice,
  hasVolume = true,
  decorate = unchanged,
  note = '',
  onPick,
}: PriceChartProps & {
  candles: Candle[]
  format?: (value: number, market: Market) => string
  hasVolume?: boolean
  /** Adds lines, marks or a band to the price. Keep it the same function between renders. */
  decorate?: (price: ChartSeries) => ChartSeries
  /** What was added, for screen readers */
  note?: string
  onPick?: (time: number) => void
}) {
  const { type, timeframe, indicators: chosen } = setup
  const drawingsKey = drawingKey(symbol, timeframe)
  const strokes = useDrawings(drawingsOn(drawingsKey))
  const ink = useDrawings((state) => state.ink)
  const addStroke = useDrawings((state) => state.add)
  const colors = useChartColors()
  const [hovered, setHovered] = useState<number | null>(null)
  const { market, ticker } = parseSymbol(symbol)

  const plots = useMemo(
    () =>
      chosen
        .filter((id) => isAvailable(id, timeframe, hasVolume))
        .map((id) => plot(id, candles, market, colors)),
    [candles, chosen, colors, hasVolume, market, timeframe],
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
    const price = decorate(pricePlot(candles, type, colors, (value) => format(value, market)))
    const panes = hasVolume ? [price, volume] : [price]
    return [...panes, ...placeInPanes(plots, panes.length)]
  }, [candles, colors, decorate, format, hasVolume, market, plots, type])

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
      <Legend
        candles={candles}
        index={index}
        market={market}
        timeframe={timeframe}
        plots={plots}
        format={format}
        hasVolume={hasVolume}
      />
      <TimeChart
        label={`Price chart of ${ticker}, ${candles.length} candles up to ${candleTime(candles[last]!.time)}. The latest values are listed above it.${note}`}
        series={series}
        height={chartHeight(setup, hasVolume)}
        paneHeights={paneHeights(setup, hasVolume)}
        viewKey={`${symbol} ${timeframe}`}
        formatAxisTime={axisTime}
        formatTime={candleTime}
        onHover={setHovered}
        onPick={onPick}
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

/** Values of the candle under the pointer, or of the latest one. */
function Legend({
  candles,
  index,
  market,
  timeframe,
  plots,
  format,
  hasVolume,
}: {
  candles: Candle[]
  index: number
  market: Market
  timeframe: Timeframe
  plots: Plot[]
  format: (value: number, market: Market) => string
  hasVolume: boolean
}) {
  const candle = candles[index]!
  const previous = candles[index - 1]
  const values = [
    ['Open', format(candle.open, market)],
    ['High', format(candle.high, market)],
    ['Low', format(candle.low, market)],
    ['Close', format(candle.close, market)],
    ...(hasVolume ? [['Volume', formatCount(candle.volume, market)]] : []),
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
        <HelpTip terms={hasVolume ? explain('ohlc', 'volume') : explain('ohlc')} />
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
