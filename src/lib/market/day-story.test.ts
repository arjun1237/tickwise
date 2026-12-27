import { describe, expect, it } from 'vitest'

import type { Sector, Stock } from '@/lib/schemas/market-data'

import { moveLimit, tellDay, turningPoints } from './day-story'

const stock = (name: string, sector: Sector, sharesOutstanding: number): Stock => ({
  type: 'stock',
  symbol: `NSE:${name}`,
  name,
  market: 'IN',
  sector,
  sharesOutstanding,
})
/** A straight line through the given values, with nine steps between two of them */
const through = (...values: number[]) =>
  values.flatMap((value, i) => {
    const next = values[i + 1]
    if (next === undefined) return [value]
    return Array.from({ length: 10 }, (_, step) => value + ((next - value) * step) / 10)
  })
const day = (moves: Record<string, number[]>) => ({
  times: Object.values(moves)[0]!.map((_, i) => i * 300_000),
  stocks: Object.entries(moves).map(([name, values]) => ({
    symbol: `NSE:${name}`,
    previousClose: 100,
    prices: values.map((move) => 100 * (1 + move)),
  })),
})

describe('turningPoints', () => {
  it('finds the tops and bottoms', () => {
    expect(turningPoints(through(0, 0.01, -0.01, 0.005), 0.004)).toEqual([0, 10, 20, 30])
  })

  it('ignores turns below the threshold', () => {
    expect(turningPoints(through(0, 0.01, 0.008, 0.02), 0.004)).toEqual([0, 30])
  })

  it('gives long quiet stretches at both ends their own chapter', () => {
    expect(turningPoints(through(0, 0, 0.01, 0.01), 0.004)).toEqual([0, 10, 20, 30])
  })

  it('works right after the open', () => {
    expect(turningPoints([0.01], 0.004)).toEqual([0])
    expect(turningPoints([0.01, 0.011], 0.004)).toEqual([0, 1])
  })
})

describe('tellDay', () => {
  const stocks = [
    stock('BANK', 'Financials', 60),
    stock('LENDER', 'Financials', 10),
    stock('SOFT', 'Technology', 30),
  ]

  it('weighs companies by value', () => {
    const { line } = tellDay(stocks, day({ BANK: [0.01], LENDER: [0], SOFT: [0.02] }))
    expect(line[0]).toBeCloseTo(0.012)
  })

  it('names who moved the market in each chapter, and who held against it', () => {
    const { chapters, shape } = tellDay(
      stocks,
      day({
        BANK: through(0.005, 0.02, -0.01),
        LENDER: through(0.005, 0.01, 0),
        SOFT: through(0.005, 0, 0.01),
      }),
    )
    expect(chapters.map(({ from, to, way }) => [from, to, way])).toEqual([
      [0, 0, 'up'],
      [0, 10, 'up'],
      [10, 20, 'down'],
    ])
    const [, rise, fall] = chapters
    expect(rise).toMatchObject({ sector: 'Financials' })
    expect(rise!.leader!.stock.name).toBe('BANK')
    expect(rise!.against!.stock.name).toBe('SOFT')
    // Measured from the start of the chapter, not from the previous close
    expect(fall!.leader!.change).toBeCloseTo(0.99 / 1.02 - 1)
    expect(shape).toBe('gaveUp')
  })

  it('names nobody when nothing happened', () => {
    const flat = through(0, 0.0002, 0)
    const { chapters, shape } = tellDay(stocks, day({ BANK: flat, LENDER: flat, SOFT: flat }))
    expect(chapters.map(({ way, leader }) => [way, leader])).toEqual([
      ['flat', undefined],
      ['flat', undefined],
    ])
    expect(shape).toBe('flat')
  })

  it('never tells more than five chapters after the opening', () => {
    const wild = through(...Array.from({ length: 20 }, (_, i) => (i % 2 ? 0.01 : -0.01)))
    const { chapters } = tellDay(stocks, day({ BANK: wild, LENDER: wild, SOFT: wild }))
    expect(chapters.length).toBeLessThanOrEqual(6)
  })

  it.each([
    [[0, -0.01, 0.01], 'recovered'],
    [[0, 0.01], 'upNearHigh'],
    [[0, 0.02, 0.005], 'upOffHigh'],
    [[0, -0.01], 'downNearLow'],
    [[0, -0.02, -0.005], 'downOffLow'],
  ])('sums up %j as %s', (values, shape) => {
    const moves = through(...values)
    expect(tellDay(stocks, day({ BANK: moves, LENDER: moves, SOFT: moves })).shape).toBe(shape)
  })
})

it.each([
  ['a quiet day', [0.001, -0.002], 0.01],
  ['a normal day', [0.012, -0.0207], 0.025],
  ['an extreme stock', [0.012, -0.18], 0.05],
])('picks the scale for %s', (_, moves, limit) => {
  expect(moveLimit(moves)).toBe(limit)
})
