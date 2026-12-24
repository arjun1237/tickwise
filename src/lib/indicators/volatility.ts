import type { Candle } from '@/lib/schemas/market-data'

import { average, rolling, wilder, type Series } from './smoothing'

/** Average true range: how far the price usually moves per candle, including gaps. */
export function atr(candles: Candle[], period = 14): Series {
  const trueRanges = candles.map(({ high, low }, i) => {
    const previousClose = candles[i - 1]?.close
    if (previousClose === undefined) return high - low
    return Math.max(high, previousClose) - Math.min(low, previousClose)
  })
  return wilder(trueRanges, period)
}

export interface BollingerBands {
  upper: Series
  middle: Series
  lower: Series
}

/** Bollinger Bands: a moving average, and lines `width` standard deviations around it. */
export function bollingerBands(candles: Candle[], period = 20, width = 2): BollingerBands {
  const closes = candles.map(({ close }) => close)
  const middle = rolling(closes, period, average)
  const deviation = rolling(closes, period, (window) => {
    const mean = average(window)
    return Math.sqrt(average(window.map((close) => (close - mean) ** 2)))
  })
  const band = (side: 1 | -1): Series =>
    middle.map((value, i) => {
      const spread = deviation[i] ?? null
      return value === null || spread === null ? null : value + side * width * spread
    })
  return { upper: band(1), middle, lower: band(-1) }
}
