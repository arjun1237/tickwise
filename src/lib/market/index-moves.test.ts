import { describe, expect, it } from 'vitest'

import type { Quote } from '@/lib/schemas/market-data'

import { explainIndexMove, indexMembers, sortMembers, weightOf } from './index-moves'
import type { QuotedStock } from './overview'

const quote = (previousClose: number, change: number): Quote => ({
  symbol: 'NSE:A',
  price: previousClose * (1 + change),
  previousClose,
  open: previousClose,
  high: previousClose * 1.1,
  low: previousClose * 0.9,
  volume: 0,
  time: 0,
})
const row = (name: string, change: number): QuotedStock => ({
  stock: {
    type: 'stock',
    symbol: `NSE:${name}`,
    name,
    market: 'IN',
    sector: 'Energy',
    sharesOutstanding: 1,
  },
  quote: quote(100, change),
})
const names = (rows: QuotedStock[]) => rows.map(({ stock }) => stock.name)

const rows = [row('A', 0.01), row('B', -0.02), row('C', 0.05), row('D', 0), row('E', -0.01)]
const companies = [
  { symbol: 'NSE:C', weight: 0.05 },
  { symbol: 'NSE:A', weight: 0.3 },
  { symbol: 'NSE:B', weight: 0.2 },
  { symbol: 'NSE:D', weight: 0.1 },
  { symbol: 'NSE:E', weight: 0.1 },
  // In the index, but not a stock that Tickwise has
  { symbol: 'NSE:Z', weight: 0.02 },
]
// Up 10 points
const index = quote(10_000, 0.001)
const members = indexMembers({ companies }, rows, index)

describe('indexMembers', () => {
  it('turns weights and moves into index points, the largest weight first', () => {
    expect(names(members)).toEqual(['A', 'B', 'D', 'E', 'C'])
    expect(members[0]!.points).toBeCloseTo(30) // 30% of a move of 1%, on 10,000 points
    expect(members[1]!.points).toBeCloseTo(-40)
  })

  it('leaves out a company without a quote', () => {
    expect(names(members)).not.toContain('Z')
    expect(weightOf(members)).toBeCloseTo(0.75)
  })
})

describe('explainIndexMove', () => {
  const { total, up, down, others } = explainIndexMove(members, index)

  it('puts the strongest push first on each side, whatever the size of the company', () => {
    expect(names(up)).toEqual(['A', 'C'])
    expect(up[1]!.points).toBeCloseTo(25)
    expect(names(down)).toEqual(['B', 'E'])
  })

  it('gives the rest of the move to the companies that are not covered', () => {
    expect(total).toBeCloseTo(10)
    expect(others).toBeCloseTo(10 - (30 - 40 + 25 - 10))
  })

  it('leaves the whole move to the others if no company is covered', () => {
    expect(explainIndexMove([], index)).toMatchObject({ up: [], down: [], others: total })
  })
})

describe('weightOf', () => {
  it('adds up the largest companies', () => {
    expect(weightOf(members, 2)).toBeCloseTo(0.5)
  })
})

describe('sortMembers', () => {
  it('sorts by any column, both ways', () => {
    expect(names(sortMembers(members, 'name', false))).toEqual(['A', 'B', 'C', 'D', 'E'])
    expect(names(sortMembers(members, 'today', true))[0]).toBe('C')
    expect(names(sortMembers(members, 'points', false))[0]).toBe('B')
    expect(names(sortMembers(members, 'weight', true))).toEqual(names(members))
  })
})
