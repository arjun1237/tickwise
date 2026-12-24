import type { Horizon } from '@/lib/schemas/chart'
import type { Candle } from '@/lib/schemas/market-data'

/**
 * How many candles of the signal's timeframe a run-up covers, and how long after it to look:
 * an hour and an hour, a week and 15 days, a quarter and a year.
 */
export const runUpRules = {
  day: { back: 12, ahead: 12 },
  month: { back: 5, ahead: 15 },
  year: { back: 13, ahead: 52 },
} as const satisfies Record<Horizon, { back: number; ahead: number }>

/** The biggest tenth of the rises count as a jump, and the biggest tenth of the falls as a drop. */
const UNUSUAL = 0.1
/** Fewer past moves than this say too little about what is usual. */
const MIN_MOVES = 100
/** Below this many past jumps, what came next is mostly luck. */
export const MIN_CASES = 10

export interface RunUp {
  /** The latest move, as a ratio */
  move: number
  kind: 'jump' | 'ordinary' | 'drop'
  /** Part of the past moves that were smaller, counting falls as smaller than rises */
  rank: number
  /** Past moves of this kind, and in how many of them the price was higher afterwards. */
  after: { count: number; higher: number } | null
  /** How often the price was higher after the same time, whatever came before */
  usuallyHigher: number
}

/**
 * Whether the price has just moved unusually fast for this stock, and what came after such
 * moves. The last candle may still be forming. Null with too little history.
 */
export function findRunUp(
  candles: Candle[],
  { back, ahead }: { back: number; ahead: number },
): RunUp | null {
  const closes = candles.map(({ close }) => close)
  const last = closes.length - 1
  const moveAt = (i: number) => closes[i]! / closes[i - back]! - 1
  // Without the latest move, which is the one to judge
  const past = closes.slice(back, last).map((_, i) => moveAt(i + back))
  const cases = past.length - ahead
  if (past.length < MIN_MOVES || cases <= 0) return null

  const sorted = past.toSorted((a, b) => a - b)
  const quantile = (share: number) => sorted[Math.floor(share * (sorted.length - 1))]!
  // A rise is never a drop, also when nearly all other moves were bigger rises
  const isJump = (move: number) => move > 0 && move >= quantile(1 - UNUSUAL)
  const isDrop = (move: number) => move < 0 && move <= quantile(UNUSUAL)

  const isHigher = (i: number) => closes[i + ahead]! > closes[i]!
  const starts = past.slice(0, cases).map((_, i) => i + back)
  const countAfter = (isAlike: (move: number) => boolean) => {
    const found: number[] = []
    for (const i of starts) {
      // One jump lasts several candles, so count it once
      const previous = found.at(-1)
      if (isAlike(moveAt(i)) && (previous === undefined || i >= previous + ahead)) found.push(i)
    }
    return { count: found.length, higher: found.filter(isHigher).length }
  }

  const move = moveAt(last)
  const kind = isJump(move) ? 'jump' : isDrop(move) ? 'drop' : 'ordinary'
  return {
    move,
    kind,
    rank: past.filter((other) => other < move).length / past.length,
    after: kind === 'ordinary' ? null : countAfter(kind === 'jump' ? isJump : isDrop),
    usuallyHigher: starts.filter(isHigher).length / starts.length,
  }
}
