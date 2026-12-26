import { describe, expect, it } from 'vitest'

import type { FinancialYear, KeyRatios } from '@/lib/schemas/fundamentals'

import {
  basisOf,
  compareGrowth,
  growthInPrice,
  knownPes,
  pastGrowth,
  profitNeeded,
  resolvePe,
  returnAt,
  selfFundedGrowth,
  worthOf,
  type Assumptions,
} from './what-if'

const year = (extra: Partial<FinancialYear> = {}): FinancialYear => ({
  endDate: '2026-03-31',
  publishedOn: '2026-05-30',
  revenue: 1000,
  netProfit: 100,
  equity: 500,
  debt: 250,
  earningsPerShare: 10,
  dividendPerShare: 4,
  closingPrice: 200,
  ...extra,
})
const earning = (...amounts: number[]) =>
  amounts.map((earningsPerShare) => year({ earningsPerShare }))

const basis = { earnings: 10, payout: 0.4 }
const assumptions: Assumptions = { growth: 0.1, endPe: 20, wanted: 0.12, span: 5 }

describe('worthOf', () => {
  it('adds the dividends and the price at the end, in money of today', () => {
    const worth = worthOf(basis, assumptions)
    expect(worth.endEarnings).toBeCloseTo(10 * 1.1 ** 5)
    expect(worth.endPrice).toBeCloseTo(20 * 10 * 1.1 ** 5)
    expect(worth.dividends).toBeCloseTo(4 * (1.1 + 1.1 ** 2 + 1.1 ** 3 + 1.1 ** 4 + 1.1 ** 5))
    expect(worth.fromPrice).toBeCloseTo((200 * 1.1 ** 5) / 1.12 ** 5)
    expect(worth.today).toBeCloseTo(worth.fromPrice + worth.fromDividends)
  })

  it('discounts each dividend by the years until it is paid', () => {
    // Growth and return cancel out, so each of the five is worth 4 today
    expect(worthOf(basis, { ...assumptions, wanted: 0.1 })).toMatchObject({
      fromDividends: expect.closeTo(20) as number,
      fromPrice: expect.closeTo(200) as number,
    })
  })
})

describe('growthInPrice', () => {
  it('finds the growth at which the share is worth its price', () => {
    for (const growth of [-0.15, 0, 0.08, 0.35]) {
      const { today } = worthOf(basis, { ...assumptions, growth })
      expect(growthInPrice(basis, today, assumptions)).toBeCloseTo(growth, 6)
    }
  })

  it('is higher for a higher price, a lower P/E and a higher return', () => {
    const usual = growthInPrice(basis, 200, assumptions)!
    expect(growthInPrice(basis, 300, assumptions)).toBeGreaterThan(usual)
    expect(growthInPrice(basis, 200, { ...assumptions, endPe: 15 })).toBeGreaterThan(usual)
    expect(growthInPrice(basis, 200, { ...assumptions, wanted: 0.15 })).toBeGreaterThan(usual)
  })

  it('gives up on a price that no believable growth explains', () => {
    expect(growthInPrice({ earnings: 0.01, payout: 0 }, 1e7, assumptions)).toBeNull()
  })
})

it('finds the return of buying at a price', () => {
  const { today } = worthOf(basis, assumptions)
  expect(returnAt(basis, today, assumptions)).toBeCloseTo(0.12, 6)
  expect(returnAt(basis, today * 1.5, assumptions)).toBeLessThan(0.12)
  expect(returnAt(basis, today * 10, assumptions)).toBeLessThan(0)
})

describe('a company with a loss', () => {
  it('has nothing that could grow', () => {
    expect(basisOf(earning(10, -2))).toBeNull()
    expect(basisOf(earning(10, 0))).toBeNull()
  })

  it('has a profit that the price needs instead', () => {
    const needed = profitNeeded(200, assumptions)
    expect((needed * 20) / 1.12 ** 5).toBeCloseTo(200)
  })
})

it('uses the usual payout, and never more than the whole profit', () => {
  expect(basisOf([year(), year({ dividendPerShare: 2 })])?.payout).toBeCloseTo(0.3)
  expect(basisOf([year({ dividendPerShare: 15 })])?.payout).toBe(1)
  expect(basisOf([year({ dividendPerShare: 0 })])?.payout).toBe(0)
})

describe('knownPes', () => {
  const sector: KeyRatios = {
    priceToEarnings: 25,
    returnOnEquity: null,
    debtToEquity: null,
    earningsGrowth: null,
    dividendYield: null,
  }

  it('starts with the sector', () => {
    expect(knownPes(300, [year()], sector)).toEqual([
      { source: 'sector', value: 25 },
      { source: 'past', value: 20 },
      { source: 'now', value: 30 },
    ])
  })

  it('leaves out what is missing', () => {
    expect(knownPes(300, [year()], null)[0]).toEqual({ source: 'past', value: 20 })
    expect(knownPes(300, earning(-1), null)).toEqual([])
  })
})

it('uses the chosen P/E, and otherwise the first known one', () => {
  const known = [
    { source: 'sector', value: 25 },
    { source: 'now', value: 30 },
  ] as const
  expect(resolvePe(null, [...known])).toBe(25)
  expect(resolvePe('now', [...known])).toBe(30)
  expect(resolvePe(12, [...known])).toBe(12)
  // The sector figure can disappear when the data reloads
  expect(resolvePe('past', [...known])).toBe(25)
  expect(resolvePe(null, [])).toBeNull()
})

it('looks back as far as there was a profit', () => {
  expect(pastGrowth(earning(...Array.from({ length: 11 }, (_, i) => 1.1 ** i)))).toEqual({
    growth: expect.closeTo(0.1) as number,
    span: 10,
  })
  expect(pastGrowth(earning(-3, 1, 1, 1, 8))).toEqual({
    growth: expect.closeTo(1) as number,
    span: 3,
  })
  expect(pastGrowth(earning(1, 2, 3))).toBeNull()
  expect(pastGrowth(earning(1, 2, 3, -4))).toBeNull()
})

it('limits the growth of a bank to what its kept profit pays for', () => {
  expect(selfFundedGrowth([year()], basis)).toBeCloseTo(0.2 * 0.6)
  expect(selfFundedGrowth([year({ equity: -5 })], basis)).toBeNull()
})

it('calls growth rates within a point the same', () => {
  expect(compareGrowth(0.105, 0.1)).toBe('similar')
  expect(compareGrowth(0.12, 0.1)).toBe('faster')
  expect(compareGrowth(-0.05, 0.1)).toBe('slower')
})
