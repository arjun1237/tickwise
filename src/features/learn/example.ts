import type { Candle } from '@/lib/schemas/market-data'

// Made-up prices for the drawings. They run through the same calculations as the real chart.

const MINUTE = 60_000
/** An opening bell in India, because VWAP needs to know when a trading day starts. */
const FIRST = Date.UTC(2026, 11, 1, 3, 45)

/** Swings, a slow rise and some noise. The same every time. */
const wave = (i: number) =>
  100 + 11 * Math.sin(i / 10) + 0.12 * i + 1.9 * Math.sin(i * 1.9) + 1.5 * Math.cos(i * 0.83)

export const exampleCandles = (count: number): Candle[] =>
  Array.from({ length: count }, (_, i) => {
    const open = wave(i - 1)
    const close = wave(i)
    return {
      time: FIRST + i * 5 * MINUTE,
      open,
      close,
      high: Math.max(open, close) + 0.5 + Math.abs(Math.sin(i * 2.3)) * 1.7,
      low: Math.min(open, close) - 0.5 - Math.abs(Math.cos(i * 1.7)) * 1.7,
      volume: 30 + 25 * Math.abs(Math.sin(i * 1.3)) + 12 * Math.abs(close - open),
    }
  })

/** Joins every `size` candles into one, as a longer timeframe does. */
export function joinCandles(candles: Candle[], size: number): Candle[] {
  const joined: Candle[] = []
  for (let i = 0; i < candles.length; i += size) {
    const group = candles.slice(i, i + size)
    joined.push({
      time: group[0]!.time,
      open: group[0]!.open,
      close: group.at(-1)!.close,
      high: Math.max(...group.map(({ high }) => high)),
      low: Math.min(...group.map(({ low }) => low)),
      volume: group.reduce((sum, { volume }) => sum + volume, 0),
    })
  }
  return joined
}
