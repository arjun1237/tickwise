import { describe, expect, it } from 'vitest'

import type { Candle } from '@/lib/schemas/market-data'

import { gainToRecover, largestAmount, parseAmount, pastFalls } from './risk'

const bar = (open: number, low: number, time = 0): Candle => ({
  time,
  open,
  high: open,
  low,
  close: open,
  volume: 1,
})

describe('pastFalls', () => {
  /** Lows from 1 to 200 below an open of 1,000, in a mixed order. */
  const spread = Array.from({ length: 200 }, (_, i) => bar(1000, 1000 - (((i * 7) % 200) + 1), i))

  it('needs enough history', () => {
    expect(pastFalls([], 1)).toBeNull()
    expect(pastFalls(spread.slice(0, 113), 15)).toBeNull()
    expect(pastFalls(spread.slice(0, 114), 15)).toMatchObject({ periods: 100 })
  })

  it('ranks the falls', () => {
    const falls = pastFalls(spread, 1)!
    expect(falls.worst).toBeCloseTo(-0.2)
    expect(falls.bad).toBeCloseTo(-0.19) // 10 of 200 fell further
    expect(falls.usual).toBeCloseTo(-0.1)
    expect(falls).toMatchObject({ periods: 200, since: 0 })
  })

  it('looks at the whole holding time and no further', () => {
    const quiet = Array.from({ length: 120 }, () => bar(100, 100))
    const crash = bar(100, 50)
    // The 3 periods that include the crash, out of 121 - 2
    const candles = [...quiet.slice(0, 60), crash, ...quiet.slice(60)]
    expect(pastFalls(candles, 3)).toMatchObject({ worst: -0.5, bad: 0, periods: 119 })
    // More than 1 in 20 of the periods when it is held for longer
    expect(pastFalls(candles, 10)).toMatchObject({ bad: -0.5 })
  })
})

it('knows that a loss needs a bigger gain', () => {
  expect(gainToRecover(-0.5)).toBeCloseTo(1)
  expect(gainToRecover(-0.1)).toBeCloseTo(0.1111)
  expect(gainToRecover(0)).toBe(0)
})

it('finds the amount that keeps a fall within the limit', () => {
  expect(largestAmount(2500, -0.1)).toBe(25_000)
  expect(largestAmount(2500, -0.08486)).toBe(29_000)
  expect(largestAmount(50, -0.0998)).toBe(500)
  expect(largestAmount(2500, 0)).toBe(Infinity)
})

it.each([
  ['50000', 50_000],
  ['₹1,50,000', 150_000],
  [' $1,000.50 ', 1000.5],
  ['', null],
  ['0', null],
  ['-5', null],
  ['1e9', null],
  ['ten', null],
])('reads the amount %j as %j', (text, amount) => {
  expect(parseAmount(text)).toBe(amount)
})
