import { describe, expect, it } from 'vitest'

import type { Candle } from '@/lib/schemas/market-data'

import { rangePosition, yearRange } from './ranges'

it.each([
  ['at the low', 90, 90, 110, 0],
  ['at the high', 110, 90, 110, 1],
  ['in between', 95, 90, 110, 0.25],
  ['outside, when the range is older than the price', 120, 90, 110, 1],
  ['before the price has moved', 100, 100, 100, 0.5],
])('places a price %s', (_, price, low, high, position) => {
  expect(rangePosition(price, low, high)).toBe(position)
})

describe('yearRange', () => {
  const candle = (date: string, low: number, high: number): Candle => ({
    time: Date.parse(date),
    open: low,
    high,
    low,
    close: high,
    volume: 0,
  })

  it('leaves out anything older than a year', () => {
    const candles = [
      candle('2025-12-23', 10, 500),
      candle('2025-12-26', 80, 90),
      candle('2026-06-01', 95, 130),
      candle('2026-12-24', 100, 105),
    ]
    expect(yearRange(candles)).toEqual({
      low: 80,
      high: 130,
      price: 105,
      change: expect.closeTo(105 / 500 - 1) as number,
    })
  })

  it('uses what there is for a stock with a short history', () => {
    expect(yearRange([candle('2026-12-24', 100, 105)])).toEqual({
      low: 100,
      high: 105,
      price: 105,
      change: null,
    })
    expect(yearRange([])).toBeUndefined()
  })
})
