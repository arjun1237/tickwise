import type { Candle } from '@/lib/schemas/market-data'

import { companyValue, type QuotedStock } from './overview'

/** What is remembered of a stock when the user looks at the watchlist. */
export interface Glance {
  price: number
  /** The 52-week range at that time */
  low: number
  high: number
  /** Whether the price was inside a buy zone */
  inZone: boolean
  /** Start of the last daily candle, to count the trading days since */
  day: number
}

export interface Visit {
  at: number
  /** By symbol */
  stocks: Record<string, Glance>
}

export interface Visits {
  /** Kept up to date while the page is open */
  latest: Visit
  /** The visit before this one, which changes are measured from. Null on the first visit. */
  before: Visit | null
}

/** Coming back sooner than this still counts as the same visit, so a reload changes nothing. */
export const NEW_VISIT_AFTER = 4 * 3_600_000

/** Adds a look at the watchlist to the visits. */
export function addVisit(visits: Visits | null, visit: Visit): Visits {
  if (!visits) return { latest: visit, before: null }
  const isNew = visit.at - visits.latest.at > NEW_VISIT_AFTER
  return { latest: visit, before: isNew ? visits.latest : visits.before }
}

/** Trading days that a usual move is taken from. */
const USUAL_DAYS = 60
/** A move has to be this many times the usual one to be worth a mention. */
export const UNUSUAL = 2

/** How far the closing price usually moves in a day (one standard deviation), as a ratio. */
export function usualMove(closes: number[]): number | null {
  const recent = closes.slice(-USUAL_DAYS - 1)
  if (recent.length < USUAL_DAYS / 2) return null
  const moves = recent.slice(1).map((close, i) => close / recent[i]! - 1)
  const mean = moves.reduce((sum, move) => sum + move, 0) / moves.length
  return Math.sqrt(moves.reduce((sum, move) => sum + (move - mean) ** 2, 0) / moves.length)
}

export type ChangeKind = 'unusual' | 'high' | 'low' | 'zone'

export interface ChangeSince {
  /** From the price at the last visit */
  move: number
  /** Trading days since then. Zero on the same day. */
  days: number
  /** What is worth a mention. Often nothing. */
  kinds: ChangeKind[]
  /** How unusual the move is, to put the most unusual first */
  strength: number
}

/** What happened to a stock since the last visit. Expects daily candles, oldest first. */
export function changeSince(before: Glance, now: Glance, candles: Candle[]): ChangeSince {
  const move = now.price / before.price - 1
  const days = candles.filter(({ time }) => time > before.day).length
  // From before the visit, or a big move would make itself look usual
  const usual = usualMove(
    candles.filter(({ time }) => time <= before.day).map(({ close }) => close),
  )
  // Random moves add up with the square root of time
  const strength = usual ? Math.abs(move) / (usual * Math.sqrt(Math.max(1, days))) : 0
  const kinds: ChangeKind[] = []
  if (strength >= UNUSUAL) kinds.push('unusual')
  if (now.high > before.high) kinds.push('high')
  if (now.low < before.low) kinds.push('low')
  if (now.inZone && !before.inZone) kinds.push('zone')
  return { move, days, kinds, strength }
}

/**
 * The price when a stock was added. Those added before prices were saved get the close of that
 * day. Null if the history doesn't reach back that far.
 */
export function priceWhenAdded(
  { price, addedAt }: { price?: number; addedAt: number },
  candles: Candle[],
) {
  return price ?? candles.findLast(({ time }) => time <= addedAt)?.close ?? null
}

const YEAR_DAYS = 250
/** Two stocks that share fewer days than this say too little about each other. */
const MIN_SHARED = 100
/**
 * Unrelated stocks move the same way on about half of all days. Three quarters is what a
 * correlation of 0.7 leads to, which is often used as the limit for stocks that are too alike.
 */
export const ALIKE = 0.75

/** On what share of the days in the last year two stocks both rose or both fell. */
export function sameWay(one: Candle[], other: Candle[]): number | null {
  const closes = new Map(other.map(({ time, close }) => [time, close]))
  const shared = one.filter(({ time }) => closes.has(time)).slice(-YEAR_DAYS - 1)
  const days = shared.slice(1).flatMap(({ time, close }, i) => {
    const previous = shared[i]!
    const moves = [close - previous.close, closes.get(time)! - closes.get(previous.time)!]
    return moves.includes(0) ? [] : [moves[0]! > 0 === moves[1]! > 0]
  })
  return days.length < MIN_SHARED ? null : days.filter(Boolean).length / days.length
}

/** The two stocks that move most alike, by their place in the list. */
export function mostAlike(histories: Candle[][]) {
  let found: { pair: [number, number]; share: number } | null = null
  for (let i = 0; i < histories.length; i++) {
    for (let j = i + 1; j < histories.length; j++) {
      const share = sameWay(histories[i]!, histories[j]!)
      if (share !== null && (!found || share > found.share)) found = { pair: [i, j], share }
    }
  }
  return found
}

/** The most valuable companies, each from another sector, to start a list with. */
export function pickStarters(rows: QuotedStock[], count: number) {
  const seen = new Set<string>()
  return rows
    .toSorted((a, b) => companyValue(b) - companyValue(a))
    .filter(({ stock: { sector } }) => !seen.has(sector) && seen.add(sector))
    .slice(0, count)
    .map(({ stock }) => stock)
}
