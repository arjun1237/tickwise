import { expect, it } from 'vitest'

import { marketDate, tradingDaysBetween } from '@/lib/market/sessions'
import { trustFactsSchema, trustProfileSchema } from '@/lib/schemas/market-data'
import { lastYearOf, newestSplit } from '@/lib/valuation/payouts'

import { findInstrument, findTrust, trusts } from '../fixtures'
import { quoteAt } from './prices'
import { trustFactsAt, trustProfileAt } from './trusts'

const now = Date.parse('2026-12-28T06:00:00Z')
const profileOf = (symbol: string, time = now) => trustProfileAt(findInstrument(symbol)!, time)!

it('pays about its usual yield on trading days, in parts that add up', () => {
  expect(trusts).toHaveLength(16)
  for (const trust of trusts) {
    const { payouts, payoutsPerYear } = trustProfileSchema.parse(trustProfileAt(trust, now))
    for (const { exDate, amount, parts } of payouts) {
      expect(tradingDaysBetween(exDate, exDate, trust.market)).toEqual([exDate])
      if (parts) expect(parts.reduce((sum, part) => sum + part.amount, 0)).toBeCloseTo(amount, 6)
    }
    expect(payouts).toEqual(payouts.toSorted((a, b) => a.exDate.localeCompare(b.exDate)))
    const yearly = lastYearOf(payouts, payoutsPerYear, '2026-12-28').total
    const { payoutYield } = findTrust(trust.symbol)
    expect(yearly / quoteAt(trust, now).price / payoutYield).toBeGreaterThan(0.75)
    expect(yearly / quoteAt(trust, now).price / payoutYield).toBeLessThan(1.25)
  }
})

it('splits payouts about like the last real ones', () => {
  for (const { symbol, market } of trusts) {
    const { payouts, payoutsPerYear } = profileOf(symbol)
    const { split } = newestSplit(payouts, payoutsPerYear, market)!
    expect(Math.abs(split.ownShare - (findTrust(symbol).mix.ownMoney ?? 0))).toBeLessThan(0.1)
  }
})

it('says what US payouts were made of in the January after the year', () => {
  const partsOf = (day: string) =>
    profileOf('NYSE:O', Date.parse(`${day}T18:00:00Z`)).payouts.filter(
      ({ exDate, parts }) => exDate.startsWith('2026') && parts,
    )
  expect(partsOf('2027-01-20')).toHaveLength(0)
  expect(partsOf('2027-02-02')).toHaveLength(12)
})

it('never changes a payout that was already made', () => {
  const later = profileOf('NSE:EMBASSY').payouts
  const known = profileOf('NSE:EMBASSY', Date.parse('2025-06-15T06:00:00Z')).payouts
  expect(later.slice(0, known.length)).toEqual(known)
})

it('is for REITs and InvITs only', () => {
  expect(trustProfileAt(findInstrument('NSE:TCS')!, now)).toBeUndefined()
  expect(trustFactsAt(findInstrument('NSE:TCS')!, now)).toBeUndefined()
})

it('sends enough payouts for the Screener to agree with the page of a trust', () => {
  // On the second day, US REITs haven't said yet what they paid in 2026
  for (const time of [now, Date.parse('2027-01-20T18:00:00Z')]) {
    for (const trust of trusts) {
      const { payouts, payoutsPerYear } = trustFactsSchema.parse(trustFactsAt(trust, time))
      const all = profileOf(trust.symbol, time).payouts
      expect(payouts.length).toBeLessThanOrEqual(all.length)
      const today = marketDate(time, trust.market)
      expect(lastYearOf(payouts, payoutsPerYear, today)).toEqual(
        lastYearOf(all, payoutsPerYear, today),
      )
      expect(newestSplit(payouts, payoutsPerYear, trust.market)).toEqual(
        newestSplit(all, payoutsPerYear, trust.market),
      )
    }
  }
})
