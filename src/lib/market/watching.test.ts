import { describe, expect, it } from 'vitest'

import type { Candle, Sector } from '@/lib/schemas/market-data'

import {
  addVisit,
  changeSince,
  mostAlike,
  NEW_VISIT_AFTER,
  pickStarters,
  priceWhenAdded,
  sameWay,
  usualMove,
  type Glance,
  type Visit,
} from './watching'

const DAY = 86_400_000
const candles = (closes: number[]): Candle[] =>
  closes.map((close, i) => ({
    time: i * DAY,
    open: close,
    high: close,
    low: close,
    close,
    volume: 1,
  }))
/** Up and down by about 1%, so the usual move is 1% */
const calm = Array.from({ length: 120 }, (_, i) => (i % 2 ? 101 : 100))

describe('addVisit', () => {
  const visit = (at: number): Visit => ({ at, stocks: {} })

  it('has nothing to compare with on the first visit', () => {
    expect(addVisit(null, visit(0))).toEqual({ latest: visit(0), before: null })
  })

  it('keeps comparing with the same visit until the user was away for a while', () => {
    const first = addVisit(null, visit(0))
    expect(addVisit(first, visit(1000)).before).toBeNull()
    const back = addVisit(first, visit(NEW_VISIT_AFTER + 1))
    expect(back.before).toEqual(visit(0))
    expect(addVisit(back, visit(NEW_VISIT_AFTER + 2)).before).toEqual(visit(0))
  })
})

describe('usualMove', () => {
  it('is the standard deviation of the daily moves', () => {
    expect(usualMove(calm)).toBeCloseTo(0.01, 3)
  })

  it('needs some history', () => {
    expect(usualMove([100, 101, 100])).toBeNull()
  })
})

describe('changeSince', () => {
  const before: Glance = { price: 100, low: 90, high: 110, inZone: false, day: 119 * DAY }
  const after = (closes: number[], now: Partial<Glance> = {}) =>
    changeSince(
      before,
      { ...before, price: closes.at(-1) ?? 100, ...now },
      candles([...calm, ...closes]),
    )

  it('mentions a move only if it is unusual for the stock', () => {
    expect(after([101])).toMatchObject({ days: 1, kinds: [] })
    const { move, kinds } = after([103])
    expect(move).toBeCloseTo(0.03)
    expect(kinds).toEqual(['unusual'])
  })

  it('expects bigger moves after more days', () => {
    expect(after([100, 100, 100, 103])).toMatchObject({ days: 4, kinds: [] })
  })

  it('finds a new high or low and a buy zone that was reached', () => {
    expect(after([100], { high: 111, inZone: true }).kinds).toEqual(['high', 'zone'])
    expect(after([100], { low: 89 }).kinds).toEqual(['low'])
    // The old high is more than a year ago
    expect(after([100], { high: 105 }).kinds).toEqual([])
  })
})

it('uses the close of the day for a stock that was added without a price', () => {
  const history = candles([10, 11, 12])
  expect(priceWhenAdded({ price: 11.5, addedAt: DAY }, history)).toBe(11.5)
  expect(priceWhenAdded({ addedAt: 1.5 * DAY }, history)).toBe(11)
  expect(priceWhenAdded({ addedAt: -1 }, history)).toBeNull()
})

describe('sameWay', () => {
  const opposite = calm.map((close) => 201 - close)

  it('is the share of days on which both rose or both fell', () => {
    expect(sameWay(candles(calm), candles(calm.map((close) => close * 3)))).toBe(1)
    expect(sameWay(candles(calm), candles(opposite))).toBe(0)
  })

  it('says nothing with few days in common', () => {
    expect(sameWay(candles(calm), candles([1, 2, 3]))).toBeNull()
  })

  it('finds the two that are most alike', () => {
    const all = [calm, opposite, calm.map((close) => close + 5)].map(candles)
    expect(mostAlike(all)).toEqual({ pair: [0, 2], share: 1 })
    expect(mostAlike(all.slice(0, 1))).toBeNull()
  })
})

it('starts a list with big companies from different sectors', () => {
  const row = (name: string, sector: Sector, price: number) => ({
    stock: {
      type: 'stock' as const,
      symbol: `NSE:${name}`,
      name,
      market: 'IN' as const,
      sector,
      sharesOutstanding: 1,
    },
    quote: {
      symbol: `NSE:${name}`,
      price,
      previousClose: price,
      open: 1,
      high: 1,
      low: 1,
      volume: 1,
      time: 0,
    },
  })
  const rows = [
    row('SMALL', 'Energy', 1),
    row('BANK', 'Financials', 8),
    row('BANK2', 'Financials', 7),
    row('OIL', 'Energy', 9),
  ]
  expect(pickStarters(rows, 3).map(({ name }) => name)).toEqual(['OIL', 'BANK'])
})
