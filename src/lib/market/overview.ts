import { direction } from '@/lib/format/numbers'
import { rangePosition } from '@/lib/market/ranges'
import type { Quote, Sector, Stock } from '@/lib/schemas/market-data'

export interface QuotedStock {
  stock: Stock
  quote: Quote
}

const average = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length
const clamp = (value: number) => Math.min(Math.max(value, 0), 1)

/** Today's move as a ratio: 0.0124 for +1.24%. */
export const dayChange = ({ price, previousClose }: Quote) => price / previousClose - 1

/** What the whole company was worth at the previous close. Doesn't move during the day. */
export const companyValue = ({ stock, quote }: QuotedStock) =>
  stock.sharesOutstanding * quote.previousClose

/** The biggest rises and falls, largest first. A stock that shows 0.00% is in neither. */
export function topMovers(rows: QuotedStock[], limit: number) {
  const sorted = [...rows].sort((a, b) => dayChange(b.quote) - dayChange(a.quote))
  const moving = (way: 'up' | 'down') =>
    sorted.filter(({ quote }) => direction(dayChange(quote)) === way)
  return { gainers: moving('up').slice(0, limit), losers: moving('down').reverse().slice(0, limit) }
}

export interface SectorGroup {
  sector: Sector
  rows: QuotedStock[]
  /** Average move, in which bigger companies count for more. */
  change: number
}

/** Stocks by sector, the most valuable sector first. */
export function groupBySector(rows: QuotedStock[]): SectorGroup[] {
  const sectors = [...new Set(rows.map(({ stock }) => stock.sector))]
  return sectors
    .map((sector) => {
      const members = rows.filter(({ stock }) => stock.sector === sector)
      const value = members.reduce((sum, row) => sum + companyValue(row), 0)
      const gained = members.reduce((sum, row) => sum + companyValue(row) * dayChange(row.quote), 0)
      return { sector, rows: members, change: gained / value, value }
    })
    .sort((a, b) => b.value - a.value)
    .map(({ sector, rows: members, change }) => ({ sector, rows: members, change }))
}

/** An average move of this size counts as fully strong or weak. */
const STRONG_MOVE = 0.02

const moods = [
  { below: 20, label: 'Very weak' },
  { below: 40, label: 'Weak' },
  { below: 60, label: 'Mixed' },
  { below: 80, label: 'Strong' },
  { below: Infinity, label: 'Very strong' },
]

/**
 * How the market is doing today, from 0 (weak) to 100 (strong). The score is the average of
 * three equal parts: how many stocks are up, how far they moved, and how close they are to
 * their high of the day. It describes today and predicts nothing.
 */
export function marketMood(quotes: Quote[]) {
  const changes = quotes.map(dayChange)
  const rising = changes.filter((change) => direction(change) === 'up').length
  const flat = changes.filter((change) => direction(change) === 'flat').length
  const averageChange = average(changes)

  const breadth = (rising + flat / 2) / quotes.length
  const strength = clamp(0.5 + averageChange / STRONG_MOVE / 2)
  const position = average(quotes.map(({ price, low, high }) => rangePosition(price, low, high)))

  const score = Math.round(average([breadth, strength, position]) * 100)
  const { label } = moods.find(({ below }) => score < below)!
  return { score, label, rising, total: quotes.length, averageChange }
}
