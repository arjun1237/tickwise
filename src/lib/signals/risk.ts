import type { Horizon } from '@/lib/schemas/chart'
import type { Candle, Timeframe } from '@/lib/schemas/market-data'

/** How long the money would be at risk, in candles that go back far enough. */
export const riskRules = {
  day: { timeframe: '1D', hold: 1 },
  month: { timeframe: '1D', hold: 15 },
  year: { timeframe: '1W', hold: 52 },
} as const satisfies Record<Horizon, { timeframe: Timeframe; hold: number }>

/** Fewer past periods than this can't show what happens in 1 of 20. */
const MIN_PERIODS = 100

/** How far the price fell below a purchase, as negative ratios: -0.1 is 10% below it. */
export interface PastFalls {
  /** Half of the periods fell further. */
  usual: number
  /** 1 in 20 periods fell further. */
  bad: number
  worst: number
  periods: number
  /** Start of the first period */
  since: number
}

/**
 * Buys at the open of every candle and finds the lowest price within the holding time. Counts
 * the lowest price and not the last one, as that is what an owner has to sit through. Needs
 * finished candles. Null with too little history.
 */
export function pastFalls(candles: Candle[], hold: number): PastFalls | null {
  const periods = candles.length - hold + 1
  if (periods < MIN_PERIODS) return null
  const falls = candles
    .slice(0, periods)
    .map(({ open }, i) => {
      const lowest = Math.min(...candles.slice(i, i + hold).map(({ low }) => low))
      return Math.min(0, lowest / open - 1)
    })
    .sort((a, b) => a - b)
  return {
    usual: falls[Math.floor(periods / 2)]!,
    bad: falls[Math.floor(periods / 20)]!,
    worst: falls[0]!,
    periods,
    since: candles[0]!.time,
  }
}

/** The gain it takes to get back to the start after a loss. Both are ratios. */
export const gainToRecover = (loss: number) => 1 / (1 + loss) - 1

/**
 * The biggest amount for which a fall costs no more than the limit. Rounded down to two digits,
 * as past falls are only a rough guide: 29,461 becomes 29,000.
 */
export function largestAmount(limit: number, fall: number) {
  if (fall === 0) return Infinity
  const amount = limit / -fall
  const unit = 10 ** (Math.floor(Math.log10(amount)) - 1)
  return Math.floor(amount / unit) * unit
}

/** An amount someone typed, with or without a currency and commas. Null if it isn't one. */
export function parseAmount(text: string): number | null {
  const digits = text.replace(/[\s,₹$]/g, '')
  if (!/^\d{1,12}(\.\d*)?$/.test(digits)) return null
  const amount = Number(digits)
  return amount > 0 ? amount : null
}
