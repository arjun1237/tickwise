import type { IndexCompanies, Quote } from '@/lib/schemas/market-data'

import { dayChange, type QuotedStock } from './overview'

export interface IndexMember extends QuotedStock {
  /** Part of the whole index, from 0 to 1 */
  weight: number
  /** How many index points its move today added, or took away if negative */
  points: number
}

/**
 * The covered companies of an index with what each did to it today, the largest weight first.
 * Skips a company without a quote, so it counts as one that isn't covered.
 */
export function indexMembers(
  { companies }: Pick<IndexCompanies, 'companies'>,
  rows: QuotedStock[],
  index: Quote,
): IndexMember[] {
  const bySymbol = new Map(rows.map((row) => [row.stock.symbol, row]))
  return companies
    .flatMap(({ symbol, weight }) => {
      const row = bySymbol.get(symbol)
      return row
        ? [{ ...row, weight, points: weight * dayChange(row.quote) * index.previousClose }]
        : []
    })
    .sort((a, b) => b.weight - a.weight)
}

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0)

/** Smaller moves show as 0.00 points. */
const VISIBLE = 0.005

/** What moved an index today, in index points. */
export function explainIndexMove(members: IndexMember[], index: Quote) {
  const total = index.price - index.previousClose
  const byPoints = members.toSorted((a, b) => b.points - a.points)
  return {
    total,
    /** Companies that pushed it up, the strongest push first */
    up: byPoints.filter(({ points }) => points >= VISIBLE),
    /** Companies that pulled it down, the strongest pull first */
    down: byPoints.filter(({ points }) => points <= -VISIBLE).reverse(),
    /** What the covered companies don't explain, so it comes from the others */
    others: total - sum(members.map(({ points }) => points)),
  }
}

/** How much of the index the first `count` companies make up, or all of the covered ones. */
export const weightOf = (members: IndexMember[], count = members.length) =>
  sum(members.slice(0, count).map(({ weight }) => weight))

export type MemberSort = 'name' | 'weight' | 'today' | 'points'

const compare: Record<MemberSort, (a: IndexMember, b: IndexMember) => number> = {
  name: (a, b) => a.stock.name.localeCompare(b.stock.name),
  weight: (a, b) => a.weight - b.weight,
  today: (a, b) => dayChange(a.quote) - dayChange(b.quote),
  points: (a, b) => a.points - b.points,
}

export function sortMembers(members: IndexMember[], key: MemberSort, isDescending: boolean) {
  const way = isDescending ? -1 : 1
  return members.toSorted((a, b) => way * compare[key](a, b))
}
