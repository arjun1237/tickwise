import { expect, it } from 'vitest'

import type { FinancialYear } from '@/lib/schemas/fundamentals'

import { dividendChange, dividendRecord, payoutRatio } from './dividends'

const year = (dividendPerShare: number, earningsPerShare = 10): FinancialYear => ({
  endDate: '2026-03-31',
  publishedOn: '2026-05-30',
  revenue: 1000,
  netProfit: 100,
  equity: 500,
  debt: 250,
  earningsPerShare,
  dividendPerShare,
  closingPrice: 200,
})

it('measures the dividend against the profit, if there was one', () => {
  expect(payoutRatio(year(4))).toBe(0.4)
  expect(payoutRatio(year(15))).toBe(1.5)
  expect(payoutRatio(year(4, -2))).toBeNull()
  expect(payoutRatio(year(4, 0))).toBeNull()
})

it.each([
  [2, 3, 'raised'],
  [3, 2, 'cut'],
  [2, 2, 'held'],
  [0, 2, 'started'],
  [2, 0, 'stopped'],
  [0, 0, 'none'],
] as const)('calls %d then %d "%s"', (before, now, change) => {
  expect(dividendChange(year(now), year(before))).toBe(change)
})

it('counts how often the dividend rose or fell', () => {
  expect(dividendRecord([0, 2, 3, 3, 1, 0].map((paid) => year(paid)))).toEqual({
    compared: 5,
    raised: 2,
    lowered: 2,
  })
  expect(dividendRecord([year(2)])).toEqual({ compared: 0, raised: 0, lowered: 0 })
})
