import type { Candle } from '@/lib/schemas/market-data'

const YEAR = 365 * 86_400_000

/** Where a price sits between a low and a high, from 0 to 1. In the middle if they are equal. */
export function rangePosition(price: number, low: number, high: number) {
  if (high <= low) return 0.5
  return Math.min(Math.max((price - low) / (high - low), 0), 1)
}

/**
 * The lowest and highest price of the year up to the last candle, or of all candles if they
 * cover less, and how much it changed in that year. Expects daily candles, oldest first. Nothing
 * without candles.
 */
export function yearRange(candles: Candle[]) {
  const last = candles.at(-1)
  if (!last) return undefined
  const start = candles.findIndex(({ time }) => time > last.time - YEAR)
  const year = candles.slice(start)
  const before = candles[start - 1]
  return {
    low: Math.min(...year.map(({ low }) => low)),
    high: Math.max(...year.map(({ high }) => high)),
    price: last.close,
    /** As a ratio, or null if the stock has traded for less than a year */
    change: before ? last.close / before.close - 1 : null,
  }
}
