import { describe, expect, it } from 'vitest'

import type { Candle } from '@/lib/schemas/market-data'

import { comparePerformance, rangeStart } from './performance'

const day = (date: string) => Date.parse(date)

/** Daily candles that open at 09:15 in India or 09:30 in New York. */
const history = (open: string, closes: Record<string, number>): Candle[] =>
  Object.entries(closes).map(([date, close]) => ({
    time: Date.parse(`${date}T${open}Z`),
    open: close,
    high: close * 2,
    low: close / 2,
    close,
    volume: 0,
  }))
const india = (closes: Record<string, number>) => history('03:45', closes)
const us = (closes: Record<string, number>) => history('14:30', closes)

describe('rangeStart', () => {
  it.each([
    ['1M', '2026-12-25', '2026-11-25'],
    ['1M', '2026-03-31', '2026-02-28'],
    ['6M', '2026-03-15', '2025-09-15'],
    ['YTD', '2026-12-25', '2025-12-31'],
    ['1Y', '2028-02-29', '2027-02-28'],
    ['5Y', '2026-12-25', '2021-12-25'],
  ] as const)('%s before %s is %s', (range, end, start) => {
    expect(rangeStart(range, day(end))).toBe(day(start))
  })
})

describe('comparePerformance', () => {
  it('measures from the last close on or before the start', () => {
    const result = comparePerformance(
      [india({ '2026-11-24': 50, '2026-11-27': 60, '2026-12-25': 75 })],
      '1M',
    )
    expect(result?.dates).toEqual(['2026-11-25', '2026-11-27', '2026-12-25'].map(day))
    expect(result?.stocks[0]?.changes).toEqual([0, expect.closeTo(0.2), 0.5])
    expect(result?.isShortened).toBe(false)
  })

  it('keeps the last close of a stock while only the other market trades', () => {
    const result = comparePerformance(
      [
        india({ '2026-11-25': 100, '2026-12-24': 110 }),
        us({ '2026-11-25': 10, '2026-12-23': 9, '2026-12-25': 12 }),
      ],
      '1M',
    )
    expect(result?.dates).toEqual(['2026-11-25', '2026-12-23', '2026-12-24', '2026-12-25'].map(day))
    expect(result?.stocks.map(({ changes }) => changes)).toEqual([
      [0, 0, expect.closeTo(0.1), expect.closeTo(0.1)],
      [0, expect.closeTo(-0.1), expect.closeTo(-0.1), expect.closeTo(0.2)],
    ])
  })

  it('starts all stocks together when one has a shorter history', () => {
    const result = comparePerformance(
      [
        india({ '2026-11-25': 100, '2026-12-10': 200, '2026-12-25': 300 }),
        india({ '2026-12-10': 10, '2026-12-25': 11 }),
      ],
      '1M',
    )
    expect(result?.isShortened).toBe(true)
    expect(result?.dates).toEqual(['2026-12-10', '2026-12-25'].map(day))
    expect(result?.stocks[0]?.changes).toEqual([0, 0.5])
  })

  it('finds the deepest fall from any earlier close, not from the start', () => {
    const result = comparePerformance(
      [
        india({ '2026-11-25': 100, '2026-12-01': 200, '2026-12-10': 150, '2026-12-25': 180 }),
        india({ '2026-11-25': 100, '2026-12-25': 120 }),
      ],
      '1M',
    )
    expect(result?.stocks.map(({ worstFall }) => worstFall)).toEqual([-0.25, 0])
  })

  it('has no answer without prices', () => {
    expect(comparePerformance([], '1Y')).toBeNull()
    expect(comparePerformance([[], india({ '2026-12-25': 1 })], '1Y')).toBeNull()
  })
})
