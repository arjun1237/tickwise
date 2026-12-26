import { formatLevel } from '@/lib/format/numbers'
import { heikinAshi } from '@/lib/market/candles'
import type { ChartType, IndicatorId } from '@/lib/schemas/chart'
import type { Candle, Market } from '@/lib/schemas/market-data'

import { indicators } from './catalogue'
import { macd, rsi } from './momentum'
import type { Series } from './smoothing'
import { ema, sma, supertrend } from './trend'
import { atr, bollingerBands } from './volatility'
import { vwap } from './volume'

/** The chart's theme colours that indicators use. */
export type PlotColours = Record<
  'accent' | 'text' | 'strongText' | 'up' | 'down' | 'movingAverage' | 'warning',
  string
>

/** One line or set of bars, in the form that the chart takes. */
interface PlotSeries {
  id: string
  kind: 'line' | 'histogram'
  data: { time: number; value: number | null; colour?: string }[]
  colour: string
  format: (value: number) => string
  width?: 1 | 2
  dashed?: boolean
  title?: string
  showLast?: boolean
  levels?: { value: number; colour: string }[]
}

export interface Plot {
  id: IndicatorId
  /** Colour of its main line, for the legend */
  colour: string
  dashed?: boolean
  /** Its value at one candle, in words */
  describe: (index: number) => string
  /** Without a pane number */
  series: PlotSeries[]
}

/** The price itself, drawn as `type`. */
export function pricePlot(
  candles: Candle[],
  type: ChartType,
  colors: PlotColours,
  format: (value: number) => string,
) {
  const base = { id: 'price', pane: 0, format }
  if (type === 'line') {
    const data = candles.map(({ time, close }) => ({ time, value: close }))
    return { ...base, kind: 'line' as const, data, colour: colors.accent, showLast: true }
  }
  const candlesticks = {
    ...base,
    kind: 'candles' as const,
    up: colors.up,
    down: colors.down,
  }
  if (type === 'candles') return { ...candlesticks, data: candles, showLast: true }
  // Its candles are averages, so mark the real price instead of the last candle's
  const price = candles.at(-1)?.close
  return {
    ...candlesticks,
    data: heikinAshi(candles),
    levels: price === undefined ? [] : [{ value: price, colour: colors.accent, showOnAxis: true }],
  }
}

/** The series of all plots: over the price, or in panes of their own from `firstPane` down. */
export function placeInPanes(plots: Plot[], firstPane: number) {
  let next = firstPane
  return plots.flatMap(({ id, series }) => {
    const pane = indicators[id].hasPane ? next++ : 0
    return series.map((item) => ({ ...item, pane }))
  })
}

/** Calculates an indicator and says how to draw it. */
export function plot(
  id: IndicatorId,
  candles: Candle[],
  market: Market,
  colors: PlotColours,
): Plot {
  const { name } = indicators[id]
  const format = (value: number) => formatLevel(value, market)

  const points = (values: Series, colourAt?: (index: number) => string) =>
    candles.map(({ time }, i) => ({ time, value: values[i] ?? null, colour: colourAt?.(i) }))
  const describe =
    (...lines: Series[]) =>
    (index: number) => {
      const values = lines.map((line) => line[index] ?? null).filter((value) => value !== null)
      return values.length === 0 ? 'needs more history' : values.map(format).join(' / ')
    }
  const line = (
    key: string,
    values: Series,
    colour: string,
    extra: { width?: 1 | 2; dashed?: boolean } = {},
  ) => ({ id: key, kind: 'line' as const, data: points(values), colour, format, ...extra })
  const single = (values: Series, colour: string, dashed = false): Plot => ({
    id,
    colour,
    dashed,
    describe: describe(values),
    series: [line(id, values, colour, { dashed })],
  })

  switch (id) {
    case 'ema20':
      return single(ema(candles, 20), colors.movingAverage)
    case 'ema50':
      return single(ema(candles, 50), colors.warning)
    case 'sma200':
      return single(sma(candles, 200), colors.strongText)
    case 'vwap':
      return single(vwap(candles, market), colors.accent, true)
    case 'bollinger': {
      const { upper, middle, lower } = bollingerBands(candles)
      const colour = colors.text
      return {
        id,
        colour,
        describe: describe(upper, middle, lower),
        series: [
          line('bollinger-upper', upper, colour, { width: 1 }),
          line('bollinger-middle', middle, colour, { width: 1, dashed: true }),
          line('bollinger-lower', lower, colour, { width: 1 }),
        ],
      }
    }
    case 'supertrend': {
      const { line: values, trend } = supertrend(candles)
      const colourAt = (index: number) => (trend[index] === 'up' ? colors.up : colors.down)
      // The line jumps to the other side of the price when the trend flips, so don't join it
      const flipsAfter = (index: number) =>
        index < candles.length - 1 && trend[index + 1] !== trend[index]
      return {
        id,
        colour: colourAt(candles.length - 1),
        describe: (index) => {
          const way = trend[index]
          return way ? `${describe(values)(index)} ${way}` : 'needs more history'
        },
        series: [
          {
            ...line(id, values, colors.up),
            data: points(values, (index) => (flipsAfter(index) ? 'transparent' : colourAt(index))),
          },
        ],
      }
    }
    case 'rsi': {
      const values = rsi(candles)
      const levels = [30, 70].map((value) => ({ value, colour: colors.text }))
      return {
        ...single(values, colors.warning),
        series: [{ ...line(id, values, colors.warning), title: name, showLast: true, levels }],
      }
    }
    case 'macd': {
      const { macd: values, signal, histogram } = macd(candles)
      const colourAt = (index: number) => ((histogram[index] ?? 0) < 0 ? colors.down : colors.up)
      return {
        id,
        colour: colors.movingAverage,
        describe: describe(values, signal),
        series: [
          {
            id: 'macd-histogram',
            kind: 'histogram',
            data: points(histogram, colourAt),
            colour: colors.up,
            format,
          },
          line('macd-signal', signal, colors.warning, { width: 1 }),
          { ...line(id, values, colors.movingAverage), title: name, showLast: true },
        ],
      }
    }
    case 'atr': {
      const values = atr(candles)
      return {
        ...single(values, colors.text),
        series: [{ ...line(id, values, colors.text), title: name, showLast: true }],
      }
    }
  }
}
