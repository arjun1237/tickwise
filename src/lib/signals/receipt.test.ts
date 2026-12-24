import { describe, expect, it } from 'vitest'

import { combineReceipts, likelyRange, makeReceipt, MIN_TRADES } from './receipt'
import type { Trade } from './trades'

const trades = (results: number[]) =>
  results.map((result, i): Trade => ({
    boughtAt: i,
    soldAt: i,
    buyPrice: 1,
    sellPrice: 1,
    result,
    reason: 'time',
  }))
/** Wins and losses in turn. */
const mixed = (count: number, win: number, loss: number) =>
  trades(Array.from({ length: count }, (_, i) => (i % 2 ? loss : win)))

it('gives a known likely range', () => {
  // Wilson's range for 7 of 10, from published tables
  const { low, high } = likelyRange(7, 10)
  expect(low).toBeCloseTo(0.397, 3)
  expect(high).toBeCloseTo(0.892, 3)
  expect(likelyRange(0, 30).low).toBe(0)
  expect(likelyRange(30, 30).high).toBe(1)
})

describe('makeReceipt', () => {
  it('has nothing to say without trades', () => {
    expect(makeReceipt([], [0.1])).toBeNull()
  })

  it('sums up the trades and counts a zero result as no win', () => {
    expect(makeReceipt(trades([0.1, -0.05, 0]), [0.02, -0.01])).toMatchObject({
      count: 3,
      wins: 1,
      best: 0.1,
      worst: -0.05,
      anyTime: { count: 2, wins: 1, average: 0.005 },
    })
  })

  it('gives no win rate or verdict for too few trades', () => {
    const few = makeReceipt(mixed(MIN_TRADES - 1, 0.5, 0.4), [0])!
    expect([few.winRate, few.winRange, few.verdict]).toEqual([null, null, 'too-few'])
    const enough = makeReceipt(mixed(MIN_TRADES, 0.1, -0.1), [0])!
    expect(enough.winRate).toBe(0.5)
    expect(enough.verdict).toBe('similar')
  })

  it('calls a signal better or worse only when chance is unlikely to explain it', () => {
    const steady = mixed(100, 0.03, 0.01) // 2% on average, with little spread
    expect(makeReceipt(steady, [0])!.verdict).toBe('better')
    expect(makeReceipt(steady, [0.04])!.verdict).toBe('worse')
    expect(makeReceipt(steady, [0.021])!.verdict).toBe('similar')
    const wild = mixed(100, 0.52, -0.48) // Also 2%, with a wide spread
    expect(makeReceipt(wild, [0])!.verdict).toBe('similar')
  })
})

describe('combineReceipts', () => {
  it('has nothing to say without trades', () => {
    expect(combineReceipts([null, null])).toBeNull()
  })

  it('counts every trade once and leaves out stocks without trades', () => {
    const one = makeReceipt(trades([0.1]), [0])
    const three = makeReceipt(trades([-0.02, -0.02, -0.06]), [0])
    const all = combineReceipts([one, null, three])!
    expect(all).toMatchObject({ stocks: 2, count: 4, wins: 1, winRate: 0.25, worst: -0.06 })
    expect(all.average).toBeCloseTo(0)
  })

  it('compares with any time in the same mix of stocks', () => {
    // The second stock has many more candles, but the signal traded the first one more often
    const rising = makeReceipt(trades([0.1, 0.1, 0.1]), [0.1])
    const falling = makeReceipt(trades([-0.1]), Array<number>(50).fill(-0.1))
    const { average, winRate, anyTime } = combineReceipts([rising, falling])!
    expect(anyTime.average).toBeCloseTo(average)
    expect(anyTime.winRate).toBeCloseTo(winRate)
  })
})
