import type { Candle } from '@/lib/schemas/market-data'

import { average, exponential, rolling, type Series } from './smoothing'
import { atr } from './volatility'

/** Averages need nothing but the close, so a list of closing prices is enough. */
export type Closing = Pick<Candle, 'close'>

const closes = (candles: Closing[]) => candles.map(({ close }) => close)

/** Simple moving average of the close. */
export const sma = (candles: Closing[], period: number) => rolling(closes(candles), period, average)

/** Exponential moving average of the close, in which recent candles count for more. */
export const ema = (candles: Closing[], period: number) => exponential(closes(candles), period)

export interface Supertrend {
  /** Below the price while the trend is up, above it while the trend is down. */
  line: Series
  trend: ('up' | 'down' | null)[]
}

/**
 * A line that trails the price at `multiplier` times its usual range and only moves closer.
 * The trend flips when a close crosses the line. It always starts as down.
 */
export function supertrend(candles: Candle[], period = 10, multiplier = 3): Supertrend {
  const ranges = atr(candles, period)
  const line: Series = []
  const trend: Supertrend['trend'] = []

  let upper = Infinity
  let lower = -Infinity
  let isUp = false
  candles.forEach(({ high, low, close }, i) => {
    const range = ranges[i] ?? null
    if (range === null) {
      line.push(null)
      trend.push(null)
      return
    }

    // A band only loosens after the previous close went through it
    const previousClose = candles[i - 1]?.close ?? close
    const middle = (high + low) / 2
    const nextUpper = middle + multiplier * range
    const nextLower = middle - multiplier * range
    upper = previousClose > upper ? nextUpper : Math.min(nextUpper, upper)
    lower = previousClose < lower ? nextLower : Math.max(nextLower, lower)

    isUp = isUp ? close >= lower : close > upper
    line.push(isUp ? lower : upper)
    trend.push(isUp ? 'up' : 'down')
  })
  return { line, trend }
}
