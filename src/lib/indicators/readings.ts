import type { IndicatorId } from '@/lib/schemas/chart'
import type { Candle, Market } from '@/lib/schemas/market-data'

import { macd, rsi } from './momentum'
import type { Series } from './smoothing'
import { ema, sma, supertrend } from './trend'
import { atr, bollingerBands } from './volatility'
import { vwap } from './volume'

/** What an indicator says at the last candle, for others to put into words. */
export type Reading =
  | {
      kind: 'average'
      /** Of the price from the line, as a ratio */
      distance: number
      /** Near means that an ordinary candle could cross the line. */
      side: 'above' | 'near' | 'below'
      /** Candles in a row that closed on this side */
      candles: number
    }
  | { kind: 'bollinger'; place: 'above' | 'inside' | 'below'; pace: Pace }
  | { kind: 'supertrend'; way: 'up' | 'down'; distance: number; candles: number }
  | { kind: 'rsi'; value: number; level: 'overbought' | 'strong' | 'even' | 'weak' | 'oversold' }
  | { kind: 'macd'; value: number; signal: number }
  | { kind: 'atr'; share: number; pace: Pace }

/** How much the price moves compared with the last 100 candles. */
export type Pace = 'calm' | 'usual' | 'wild'

const RECENT = 100
/** Part of the usual move in a candle within which a price counts as near a line. */
const NEAR = 0.25

function paceOf(series: Series): Pace {
  const recent = series.filter((value) => value !== null).slice(-RECENT)
  const last = recent.at(-1) ?? 0
  const usual = recent.toSorted((a, b) => a - b)[Math.floor(recent.length / 2)] ?? 0
  if (last < usual * 0.75) return 'calm'
  return last > usual * 1.25 ? 'wild' : 'usual'
}

/** How many of the last candles in a row pass a test. */
function countBack(candles: Candle[], passes: (index: number) => boolean) {
  const failed = candles.findLastIndex((_, i) => !passes(i))
  return candles.length - 1 - failed
}

function readAverage(candles: Candle[], line: Series): Reading | null {
  const price = candles.at(-1)?.close
  const level = line.at(-1) ?? null
  if (price === undefined || level === null) return null
  const isAbove = price >= level
  const range = atr(candles).at(-1) ?? 0
  const isNear = Math.abs(price - level) < NEAR * range
  return {
    kind: 'average',
    distance: price / level - 1,
    side: isNear ? 'near' : isAbove ? 'above' : 'below',
    candles: countBack(candles, (i) => {
      const value = line[i] ?? null
      return value !== null && candles[i]!.close >= value === isAbove
    }),
  }
}

function levelOf(value: number) {
  if (value > 70) return 'overbought'
  if (value > 55) return 'strong'
  if (value >= 45) return 'even'
  return value >= 30 ? 'weak' : 'oversold'
}

/** Reads an indicator at the last candle. Null while it needs more history. */
export function readIndicator(id: IndicatorId, candles: Candle[], market: Market): Reading | null {
  const price = candles.at(-1)?.close
  if (price === undefined) return null
  switch (id) {
    case 'ema20':
      return readAverage(candles, ema(candles, 20))
    case 'ema50':
      return readAverage(candles, ema(candles, 50))
    case 'sma200':
      return readAverage(candles, sma(candles, 200))
    case 'vwap':
      return readAverage(candles, vwap(candles, market))
    case 'bollinger': {
      const { upper, lower } = bollingerBands(candles)
      const [top, bottom] = [upper.at(-1) ?? null, lower.at(-1) ?? null]
      if (top === null || bottom === null) return null
      const widths = upper.map((value, i) => (value === null ? null : value - lower[i]!))
      const place = price > top ? 'above' : price < bottom ? 'below' : 'inside'
      return { kind: 'bollinger', place, pace: paceOf(widths) }
    }
    case 'supertrend': {
      const { line, trend } = supertrend(candles)
      const [level, way] = [line.at(-1) ?? null, trend.at(-1) ?? null]
      if (level === null || way === null) return null
      const count = countBack(candles, (i) => trend[i] === way)
      return { kind: 'supertrend', way, distance: price / level - 1, candles: count }
    }
    case 'rsi': {
      const value = rsi(candles).at(-1) ?? null
      return value === null ? null : { kind: 'rsi', value, level: levelOf(value) }
    }
    case 'macd': {
      const lines = macd(candles)
      const [value, signal] = [lines.macd.at(-1) ?? null, lines.signal.at(-1) ?? null]
      return value === null || signal === null ? null : { kind: 'macd', value, signal }
    }
    case 'atr': {
      const ranges = atr(candles)
      const range = ranges.at(-1) ?? null
      return range === null ? null : { kind: 'atr', share: range / price, pace: paceOf(ranges) }
    }
  }
}

/** Which way a reading points. Those that only measure how much the price moves point nowhere. */
export function leaning(reading: Reading): 'up' | 'down' | 'neither' {
  switch (reading.kind) {
    case 'average':
      return ({ above: 'up', near: 'neither', below: 'down' } as const)[reading.side]
    case 'supertrend':
      return reading.way
    case 'rsi':
      if (reading.level === 'even') return 'neither'
      return reading.value > 50 ? 'up' : 'down'
    case 'macd': {
      const { value, signal } = reading
      if (value > 0 && value > signal) return 'up'
      return value < 0 && value < signal ? 'down' : 'neither'
    }
    case 'bollinger':
    case 'atr':
      return 'neither'
  }
}
