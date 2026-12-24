import type { Candle } from '@/lib/schemas/market-data'

import { exponential, startAfter, wilder, type Series } from './smoothing'
import { ema } from './trend'

/** Relative strength index: how much of the recent movement was upwards, from 0 to 100. */
export function rsi(candles: Candle[], period = 14): Series {
  if (candles.length === 0) return []
  const changes = candles.slice(1).map(({ close }, i) => close - candles[i]!.close)
  const gains = wilder(
    changes.map((change) => Math.max(change, 0)),
    period,
  )
  const losses = wilder(
    changes.map((change) => Math.max(-change, 0)),
    period,
  )
  const strength = gains.map((gain, i) => {
    const loss = losses[i] ?? null
    if (gain === null || loss === null) return null
    // A price that never moved is neither strong nor weak
    return gain + loss === 0 ? 50 : (100 * gain) / (gain + loss)
  })
  // The first candle has no change
  return startAfter(1, strength)
}

export interface Macd {
  /** The fast average minus the slow one. */
  macd: Series
  /** Average of the MACD line. */
  signal: Series
  /** The MACD line minus the signal. */
  histogram: Series
}

/** Moving average convergence divergence. */
export function macd(candles: Candle[], fast = 12, slow = 26, signalPeriod = 9): Macd {
  const minus = (a: Series, b: Series): Series =>
    a.map((value, i) => {
      const other = b[i] ?? null
      return value === null || other === null ? null : value - other
    })

  const line = minus(ema(candles, fast), ema(candles, slow))
  const known = line.filter((value) => value !== null)
  const signal = startAfter(line.length - known.length, exponential(known, signalPeriod))
  return { macd: line, signal, histogram: minus(line, signal) }
}
