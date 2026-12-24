import { expect, it } from 'vitest'

import { sessionOn } from '@/lib/market/sessions'

import {
  formatAxisTime,
  formatCandleTime,
  formatFinancialYear,
  formatMonth,
  formatQuoteTime,
} from './times'

const india = sessionOn('2026-12-23', 'IN').open
const us = sessionOn('2026-07-01', 'US').open

it('labels candles in the time of their market', () => {
  expect(formatCandleTime(india, '5m', 'IN')).toBe('23 Dec 2026, 09:15 IST')
  expect(formatCandleTime(us, '1h', 'US')).toBe('1 Jul 2026, 09:30 ET')
  expect(formatCandleTime(india, '1D', 'IN')).toBe('23 Dec 2026')
  expect(formatCandleTime(india, '1W', 'IN')).toBe('Week from 23 Dec 2026')
  expect(formatCandleTime(india, '1M', 'IN')).toBe('Dec 2026')
})

it('keeps axis labels short', () => {
  const labels = (['year', 'month', 'day', 'time'] as const).map((unit) =>
    formatAxisTime(us, unit, 'US'),
  )
  expect(labels).toEqual(['2026', 'Jul', '1', '09:30'])
})

it('dates a quote to the second', () => {
  expect(formatQuoteTime(india + 65_000, 'IN')).toBe('23 Dec 2026, 09:16:05 IST')
})

it('names the periods of company accounts', () => {
  expect(formatFinancialYear('2026-03-31')).toBe('FY26')
  expect(formatMonth('2026-06-30')).toBe('Jun 2026')
})
