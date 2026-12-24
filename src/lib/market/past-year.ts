import type { MarketYear } from '@/lib/schemas/market-data'

import { companyValue, dayChange, type QuotedStock } from './overview'
import { UNUSUAL, usualMove } from './watching'

/** A stock with its live quote and the year before today. */
export interface StockYear extends QuotedStock {
  /** The closes before today, oldest first */
  closes: number[]
  /** The lowest and highest price of the year before today */
  low: number
  high: number
}

const DAY = 86_400_000

/** Leaves out stocks without history. */
export function withYear(rows: QuotedStock[], { stocks }: MarketYear): StockYear[] {
  return rows.flatMap((row) => {
    const year = stocks.find(({ symbol }) => symbol === row.stock.symbol)
    return year ? [{ ...row, closes: year.closes, low: year.low, high: year.high }] : []
  })
}

export interface UnusualMove {
  way: 'up' | 'down'
  /** How many times the usual move of this stock it is */
  strength: number
  /** Days since a move the same way was at least as big. Null if none was in the past year. */
  daysSince: number | null
}

/** Today's move, if it is rare for this stock. `times` are those of its closes. */
export function unusualMove(
  { quote, closes }: Pick<StockYear, 'quote' | 'closes'>,
  times: number[],
): UnusualMove | null {
  const move = dayChange(quote)
  const usual = usualMove(closes)
  if (!usual || Math.abs(move) < UNUSUAL * usual) return null
  const asBig = closes.findLastIndex((close, i) => {
    if (i === 0) return false
    const past = close / closes[i - 1]! - 1
    return move > 0 ? past >= move : past <= move
  })
  return {
    way: move > 0 ? 'up' : 'down',
    strength: Math.abs(move) / usual,
    daysSince: asBig < 0 ? null : Math.round((quote.time - times[asBig]!) / DAY),
  }
}

/** All moves of today that are rare for their stock, by symbol. */
export function unusualMoves(rows: StockYear[], times: number[]) {
  const found = new Map<string, UnusualMove>()
  for (const row of rows) {
    const move = unusualMove(row, times)
    if (move) found.set(row.stock.symbol, move)
  }
  return found
}

export const periods = { week: 7, month: 30, year: 365 }
export type Period = keyof typeof periods

/**
 * The place of the last close at least this long before today. -1 if the history is too short.
 * Half a day of slack, as trading starts an hour earlier or later when the clocks change.
 */
export const startOf = (period: Period, today: number, times: number[]) =>
  times.findLastIndex((time) => time <= today - (periods[period] - 0.5) * DAY)

export type Changes = Record<'today' | Period, number | null>

/** How the value of a group of companies changed. Bigger companies count for more. */
export function groupChanges(rows: StockYear[], { today, times }: MarketYear): Changes {
  const now = rows.reduce((sum, { stock, quote }) => sum + stock.sharesOutstanding * quote.price, 0)
  const since = (period: Period) => {
    const start = startOf(period, today, times)
    if (start < 0) return null
    return (
      now /
        rows.reduce((sum, { stock, closes }) => sum + stock.sharesOutstanding * closes[start]!, 0) -
      1
    )
  }
  return {
    today: now / rows.reduce((sum, row) => sum + companyValue(row), 0) - 1,
    week: since('week'),
    month: since('month'),
    year: since('year'),
  }
}

/** Smaller changes than these say little about a direction. */
const LITTLE = { month: 0.01, year: 0.03 }

/** The month and the year in words. It describes the past and expects nothing. */
export function describeTrend({ month, year }: Pick<Changes, 'month' | 'year'>): string | null {
  if (month === null || year === null) return null
  const way = (change: number, little: number): 'up' | 'down' | 'flat' =>
    Math.abs(change) < little ? 'flat' : change > 0 ? 'up' : 'down'
  const [recent, long] = [way(month, LITTLE.month), way(year, LITTLE.year)]
  if (recent === long) {
    return {
      up: 'Up over the month and the year',
      down: 'Down over the month and the year',
      flat: 'Little changed over the month and the year',
    }[long]
  }
  const start = { up: 'Up', down: 'Down', flat: 'Little changed' }[long]
  const end = {
    up: `${long === 'down' ? 'but' : 'and'} up`,
    down: `${long === 'up' ? 'but' : 'and'} down`,
    flat: 'but little changed',
  }[recent]
  return `${start} over the year, ${end} in the last month`
}

/** Closer than this to the highest or lowest price of the year counts as near. */
export const NEAR = 0.02

export interface EdgeStock extends StockYear {
  /** How far the price is from the edge, as a share of it. Never negative. */
  distance: number
  /** Whether the edge was set today */
  isNew: boolean
}

/** Stocks close to their 52-week high or low, the closest first. */
export function nearEdge(rows: StockYear[], side: 'high' | 'low'): EdgeStock[] {
  return rows
    .map((row) => {
      const { quote, high, low } = row
      const edge = side === 'high' ? Math.max(high, quote.high) : Math.min(low, quote.low)
      return {
        ...row,
        distance: Math.abs(quote.price / edge - 1),
        isNew: side === 'high' ? quote.high > high : quote.low < low,
      }
    })
    .filter(({ distance }) => distance <= NEAR)
    .sort((a, b) => a.distance - b.distance)
}
