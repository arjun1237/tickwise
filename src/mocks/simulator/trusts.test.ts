import { expect, it } from 'vitest'

import { tradingDaysBetween } from '@/lib/market/sessions'
import { trustProfileSchema } from '@/lib/schemas/market-data'
import { lastYearOf, newestSplit } from '@/lib/valuation/payouts'

import { findInstrument, findTrust, instruments } from '../fixtures'
import { quoteAt } from './prices'
import { trustProfileAt } from './trusts'

const now = Date.parse('2026-12-28T06:00:00Z')
const trusts = instruments.filter(({ type }) => type === 'trust')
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
})
