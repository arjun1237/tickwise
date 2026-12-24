import type { Candle } from '@/lib/schemas/market-data'

const YEAR = 365 * 86_400_000

/** Where a price sits between a low and a high, from 0 to 1. In the middle if they are equal. */
export function rangePosition(price: number, low: number, high: number) {
  if (high <= low) return 0.5
  return Math.min(Math.max((price - low) / (high - low), 0), 1)
}

/**
 * The lowest and highest price of the year up to the last candle, or of all candles if they
 * cover less. Expects daily candles, oldest first. Nothing without candles.
 */
export function yearRange(candles: Candle[]) {
  const last = candles.at(-1)
  if (!last) return undefined
  const year = candles.filter(({ time }) => time > last.time - YEAR)
  return {
    low: Math.min(...year.map(({ low }) => low)),
    high: Math.max(...year.map(({ high }) => high)),
    price: last.close,
  }
}
