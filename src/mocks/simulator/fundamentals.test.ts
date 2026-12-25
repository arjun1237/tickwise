import { expect, it } from 'vitest'

import { dividendSchema, fundamentalsSchema } from '@/lib/schemas/fundamentals'
import { tradingDaysBetween } from '@/lib/market/sessions'
import { yearRange } from '@/lib/market/ranges'
import { keyRatios } from '@/lib/valuation/ratios'

import { findInstrument, stocks } from '../fixtures'
import { dividendsAt, fundamentalsAt, ratiosAt } from './fundamentals'
import { candlesUntil, quoteAt } from './prices'

const now = Date.parse('2026-12-24T06:00:00Z')

it('gives every stock valid and believable figures', () => {
  for (const { symbol } of stocks) {
    const { years, shareholding } = fundamentalsSchema.parse(fundamentalsAt(symbol, now))
    expect(years.length).toBeGreaterThanOrEqual(10)
    expect(shareholding).toHaveLength(5)
    for (const { holdings } of shareholding) {
      expect(holdings.reduce((sum, { share }) => sum + share, 0)).toBeCloseTo(1, 6)
    }
    const { priceToEarnings, returnOnEquity } = keyRatios(
      quoteAt(findInstrument(symbol)!, now).price,
      years,
    )
    expect(priceToEarnings).toBeGreaterThan(5)
    expect(priceToEarnings).toBeLessThan(120)
    expect(returnOnEquity).toBeLessThan(0.8)
  }
})

it('ends the financial year in March in India and in December in the US', () => {
  expect(fundamentalsAt('NSE:TCS', now)!.years.at(-1)!.endDate).toBe('2026-03-31')
  expect(fundamentalsAt('NASDAQ:AAPL', now)!.years.at(-1)!.endDate).toBe('2025-12-31')
  expect(fundamentalsAt('NSE:TCS', now)!.shareholding.at(-1)!.endDate).toBe('2026-09-30')
})

it('adds a year once its results are out, without changing earlier ones', () => {
  const before = fundamentalsAt('NSE:TCS', Date.parse('2027-05-20T06:00:00Z'))!.years
  const after = fundamentalsAt('NSE:TCS', Date.parse('2027-06-10T06:00:00Z'))!.years
  expect(after.at(-1)!.endDate).toBe('2027-03-31')
  expect(after.slice(0, -1)).toEqual(before.slice(1))
})

it('has no debt for financial companies and no sector for a lone company', () => {
  expect(fundamentalsAt('NSE:HDFCBANK', now)!.years.at(-1)!.debt).toBeNull()
  expect(fundamentalsAt('NSE:BHARTIARTL', now)!.sector).toBeNull()
  expect(fundamentalsAt('NSE:TCS', now)!.sector).not.toBeNull()
  expect(fundamentalsAt('NSE:NIFTY', now)).toBeUndefined()
})

it('pays dividends on trading days that add up to those in the accounts', () => {
  for (const { symbol, market } of stocks) {
    const dividends = dividendsAt(symbol, now)!
    for (const dividend of dividends) {
      const { exDate } = dividendSchema.parse(dividend)
      expect(tradingDaysBetween(exDate, exDate, market)).toHaveLength(1)
      expect(exDate <= '2026-12-24').toBe(true)
    }
    expect(dividends).toEqual(dividends.toSorted((a, b) => a.exDate.localeCompare(b.exDate)))
    // All payments for FY25 lie between these dates
    const [from, to] = market === 'IN' ? ['2024-10', '2025-10'] : ['2025-01', '2026-01']
    const paid = dividends.filter(({ exDate }) => exDate > from && exDate < to)
    const year = fundamentalsAt(symbol, now)!.years.find(({ endDate }) =>
      endDate.startsWith('2025'),
    )
    expect(paid.reduce((sum, { amount }) => sum + amount, 0)).toBeCloseTo(year!.dividendPerShare, 6)
  }
})

it('never changes a dividend that was already paid', () => {
  for (const { symbol } of stocks) {
    const later = dividendsAt(symbol, now)!
    for (const time of ['2026-01-20', '2026-03-31', '2026-06-15', '2026-09-30']) {
      const known = dividendsAt(symbol, Date.parse(`${time}T06:00:00Z`))!
      expect(later.slice(0, known.length)).toEqual(known)
      expect(later.slice(known.length).every(({ exDate }) => exDate > time)).toBe(true)
    }
  }
})

it('gives the same ratios for a whole market as for one company', () => {
  const ratios = ratiosAt('IN', now)
  expect(ratios).toHaveLength(stocks.filter(({ market }) => market === 'IN').length)
  const { symbol, ratios: first } = ratios[0]!
  const { price } = quoteAt(findInstrument(symbol)!, now)
  expect(first).toEqual(keyRatios(price, fundamentalsAt(symbol, now)!.years))
})

it.each(['IN', 'US'] as const)('measures the year like the 52-week range in %s', (market) => {
  for (const { symbol, yearChange } of ratiosAt(market, now).slice(0, 5)) {
    const range = yearRange(candlesUntil(findInstrument(symbol)!, '1D', 260, now))
    expect(yearChange).toBeCloseTo(range!.change!, 10)
  }
})
