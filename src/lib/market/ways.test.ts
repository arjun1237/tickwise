import { expect, it } from 'vitest'

import type { Trust } from '@/lib/schemas/market-data'

import { countWays } from './ways'

const trust = (kind: Trust['kind']): Trust => ({
  type: 'trust',
  symbol: 'NSE:TRUST',
  name: 'Trust',
  market: 'IN',
  kind,
})

it('counts funds with companies and with gold apart, each with its lowest fee', () => {
  const { companies, gold } = countWays(
    [
      { holds: 'manySectors', yearlyFee: 0.0005 },
      { holds: 'oneSector', yearlyFee: 0.002 },
      { holds: 'gold', yearlyFee: 0.0081 },
      { holds: 'gold', yearlyFee: 0.0059 },
      // Such as bonds
      { holds: null, yearlyFee: 0.0001 },
    ],
    [],
  )
  expect(companies).toEqual({ count: 2, lowestFee: 0.0005 })
  expect(gold).toEqual({ count: 2, lowestFee: 0.0059 })
})

it('has no fee without a fund, and counts REITs and InvITs apart', () => {
  expect(countWays([], [trust('reit'), trust('invit'), trust('reit')])).toEqual({
    companies: { count: 0, lowestFee: null },
    gold: { count: 0, lowestFee: null },
    reits: 2,
    invits: 1,
  })
})
