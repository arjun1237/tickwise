import { expect, it } from 'vitest'

import { conditionKinds } from './conditions'
import { describeCheck, describeCondition, describeValue, limitToText, parseLimit } from './words'

it('describes conditions with their limits', () => {
  expect(describeCondition('priceAbove', 1200, 'IN')).toBe('Price stays at or above ₹1,200.00')
  expect(describeCondition('returnOnEquity', 0.15, 'IN')).toBe('ROE stays at 15% or more')
  expect(describeCondition('netMargin', 0.125, 'US')).toBe('Net margin stays at 12.5% or more')
  expect(describeCondition('debtToEquity', 0.5, 'US')).toBe('Debt / Equity stays at 0.50 or less')
})

it('describes values', () => {
  expect(describeValue('trend', -0.032, 'IN')).toBe('3.2% below it')
  expect(describeValue('trend', 0.0001, 'IN')).toBe('At its average')
  expect(describeValue('dividend', -0.25, 'IN')).toBe('Cut by 25.0%')
  expect(describeValue('priceToEarnings', 24.61, 'IN')).toBe('24.6')
  expect(describeValue('priceToEarnings', null, 'IN')).toBe('Not available')
})

it('says what was checked', () => {
  const time = Date.parse('2026-05-30T00:00:00Z')
  expect(describeCheck('returnOnEquity', time, 'US')).toBe('the results of 30 May 2026')
  expect(describeCheck('fall', time + 14 * 3_600_000, 'US')).toBe('the close on 30 May 2026')
  expect(describeCheck('payout', time, 'US')).toBe('the payouts up to 30 May 2026')
})

it('reads limits as people type them', () => {
  expect(parseLimit('priceAbove', '₹1,200.50')).toBe(1200.5)
  expect(parseLimit('returnOnEquity', '15 %')).toBe(0.15)
  expect(parseLimit('salesGrowth', '0')).toBe(0)
  for (const text of ['', '0', '-5', 'lots', '1.234']) expect(parseLimit('fall', text)).toBeNull()
  for (const kind of conditionKinds) {
    expect(parseLimit(kind, limitToText(kind, 0.29)), kind).toBeCloseTo(0.29)
  }
})
