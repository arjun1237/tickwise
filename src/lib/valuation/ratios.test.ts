import { describe, expect, it } from 'vitest'

import type { FinancialYear, KeyRatios } from '@/lib/schemas/fundamentals'

import {
  compare,
  debtToEquity,
  dividendYears,
  earningsGrowth,
  fiveYearAverage,
  growth,
  keyRatios,
  profitRises,
  sectorMedians,
  streak,
} from './ratios'

const year = (extra: Partial<FinancialYear> = {}): FinancialYear => ({
  endDate: '2026-03-31',
  publishedOn: '2026-05-30',
  revenue: 1000,
  netProfit: 100,
  equity: 500,
  debt: 250,
  earningsPerShare: 10,
  dividendPerShare: 2,
  closingPrice: 200,
  ...extra,
})
const earning = (...amounts: number[]) =>
  amounts.map((earningsPerShare) => year({ earningsPerShare }))

describe('keyRatios', () => {
  it('uses the current price and the latest year', () => {
    expect(keyRatios(250, [...earning(1, 1, 1), year()])).toEqual({
      priceToEarnings: 25,
      returnOnEquity: 0.2,
      debtToEquity: 0.5,
      earningsGrowth: expect.closeTo(10 ** (1 / 3) - 1) as number,
      dividendYield: 0.008,
    })
  })

  it('leaves out what would mislead', () => {
    const loss = year({ netProfit: -50, earningsPerShare: -5, equity: -10 })
    expect(keyRatios(250, [loss])).toMatchObject({
      priceToEarnings: null,
      returnOnEquity: null,
      debtToEquity: null,
      earningsGrowth: null,
    })
    expect(debtToEquity(year({ debt: null }))).toBeNull()
  })
})

it('averages growth over three years, and only between profits', () => {
  expect(earningsGrowth(earning(5, 10, 3, 99, 80))).toBeCloseTo(1)
  expect(earningsGrowth(earning(10, 11, 12))).toBeNull()
  expect(earningsGrowth(earning(-1, 1, 2, 3))).toBeNull()
  expect(growth(110, 100)).toBeCloseTo(0.1)
  expect(growth(110, -100)).toBeNull()
  expect(growth(110, undefined)).toBeNull()
})

describe('sectorMedians', () => {
  const company = (value: number | null): KeyRatios => ({
    priceToEarnings: value,
    returnOnEquity: 0.1,
    debtToEquity: null,
    earningsGrowth: 0.1,
    dividendYield: 0,
  })

  it('takes the middle and ignores what is missing', () => {
    expect(sectorMedians([company(10), company(900), company(20)])).toMatchObject({
      priceToEarnings: 20,
      debtToEquity: null,
    })
    expect(
      sectorMedians([company(10), company(20), company(30), company(40), company(null)]),
    ).toMatchObject({ priceToEarnings: 25 })
  })

  it('needs at least three companies', () => {
    expect(sectorMedians([company(10), company(20)])).toBeNull()
    expect(sectorMedians([company(10), company(20), company(null)])).toMatchObject({
      priceToEarnings: null,
      returnOnEquity: 0.1,
    })
  })
})

it('averages the last five years that have a value', () => {
  const value = ({ earningsPerShare }: FinancialYear) =>
    earningsPerShare > 0 ? earningsPerShare : null
  expect(fiveYearAverage(earning(1000, 1, 2, 3, 4, 5), value)).toBe(3)
  expect(fiveYearAverage(earning(4, -1, 8), value)).toBe(6)
  expect(fiveYearAverage(earning(-1), value)).toBeNull()
})

it.each([
  [24.6, 27.1, 'below'],
  [30, 27.1, 'above'],
  [27.5, 27.1, 'near'],
  [0.1, -0.1, 'above'],
] as const)('says that %d is %s compared with %d', (value, usual, answer) => {
  expect(compare(value, usual)).toBe(answer)
})

it.each([
  ['falling', [0.5, 0.6, 0.5, 0.4], { way: 'falling', years: 2 }],
  ['rising from the start', [1, 2, 3], { way: 'rising', years: 2 }],
  ['unchanged', [1, 1], { way: 'rising', years: 0 }],
  ['with a gap', [3, null, 2, 1], { way: 'falling', years: 1 }],
  ['a single year', [1], { way: 'rising', years: 0 }],
])('counts a streak: %s', (_, values, answer) => {
  expect(streak(values)).toEqual(answer)
})

it('counts the years with a dividend', () => {
  const paying = (...amounts: number[]) =>
    amounts.map((dividendPerShare) => year({ dividendPerShare }))
  expect(dividendYears(paying(1, 0, 2, 3))).toBe(2)
  expect(dividendYears(paying(1, 2))).toBe(2)
  expect(dividendYears(paying(1, 0))).toBe(0)
})

it('counts the years in which the profit rose, ten at most', () => {
  const profits = (...amounts: number[]) => amounts.map((netProfit) => year({ netProfit }))
  expect(profitRises(profits(100, 120, 110, 110, 130))).toEqual({ risen: 2, years: 4 })
  expect(profitRises(profits(-50, -20))).toEqual({ risen: 1, years: 1 })
  expect(profitRises(profits(100))).toEqual({ risen: 0, years: 0 })
  const growing = Array.from({ length: 15 }, (_, i) => i + 1)
  expect(profitRises(profits(...growing))).toEqual({ risen: 10, years: 10 })
})
