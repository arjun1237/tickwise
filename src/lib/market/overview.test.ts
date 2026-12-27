import { describe, expect, it } from 'vitest'

import type { Quote, Sector } from '@/lib/schemas/market-data'

import { groupBySector, marketMood, topMovers, type QuotedStock } from './overview'

const quote = (change: number, extra: Partial<Quote> = {}): Quote => ({
  symbol: 'NSE:A',
  price: 100 * (1 + change),
  previousClose: 100,
  open: 100,
  high: 110,
  low: 90,
  volume: 0,
  time: 0,
  ...extra,
})
const row = (
  name: string,
  change: number,
  sector: Sector = 'Energy',
  sharesOutstanding = 1,
): QuotedStock => ({
  stock: { type: 'stock', symbol: `NSE:${name}`, name, market: 'IN', sector, sharesOutstanding },
  quote: quote(change),
})
const names = (rows: QuotedStock[]) => rows.map(({ stock }) => stock.name)

describe('topMovers', () => {
  const rows = [row('A', 0.01), row('B', -0.03), row('C', 0.05), row('D', 0.00001), row('E', -0.01)]

  it('lists the biggest moves first and leaves out unchanged stocks', () => {
    const { gainers, losers } = topMovers(rows, 5)
    expect([names(gainers), names(losers)]).toEqual([
      ['C', 'A'],
      ['B', 'E'],
    ])
  })

  it('stops at the limit', () => {
    const { gainers, losers } = topMovers(rows, 1)
    expect([names(gainers), names(losers)]).toEqual([['C'], ['B']])
  })
})

it('groups by sector and weighs the average by company value', () => {
  const groups = groupBySector([
    row('A', 0.04, 'Energy', 1),
    row('B', 0.01, 'Technology', 30),
    row('C', -0.02, 'Technology', 10),
  ])
  expect(groups.map(({ sector, rows }) => [sector, names(rows)])).toEqual([
    ['Technology', ['B', 'C']],
    ['Energy', ['A']],
  ])
  expect(groups[0]!.change).toBeCloseTo(0.0025)
})

describe('marketMood', () => {
  it.each([
    ['all up at the high', [quote(0.02, { high: 102 })], 100, 'Very strong'],
    ['all down at the low', [quote(-0.02, { low: 98 })], 0, 'Very weak'],
    ['balanced', [quote(0.01), quote(-0.01)], 50, 'Mixed'],
    ['nothing has traded yet', [quote(0, { high: 100, low: 100 })], 50, 'Mixed'],
    ['a crash', [quote(-0.1, { low: 90 })], 0, 'Very weak'],
  ])('%s', (_, quotes, score, label) => {
    expect(marketMood(quotes)).toMatchObject({ score, label })
  })

  it('counts the stocks that are up', () => {
    const mood = marketMood([quote(0.01), quote(0.03), quote(-0.01), quote(0)])
    expect(mood).toMatchObject({ rising: 2, total: 4 })
    expect(mood.averageChange).toBeCloseTo(0.0075)
  })
})
