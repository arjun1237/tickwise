import { expect, it } from 'vitest'

import type { Sector, Stock } from '@/lib/schemas/market-data'

import { goldPerUnit, sectorWeights } from './etf-contents'

const member = (sector: Sector, weight: number) => ({
  stock: {
    type: 'stock',
    symbol: 'NSE:X',
    name: 'X',
    market: 'IN',
    sector,
    sharesOutstanding: 1,
  } satisfies Stock,
  weight,
})

it('adds up the weights of each sector, the largest first', () => {
  expect(
    sectorWeights([
      member('Energy', 0.25),
      member('Financials', 0.25),
      member('Financials', 0.125),
    ]),
  ).toEqual([
    { sector: 'Financials', weight: 0.375 },
    { sector: 'Energy', weight: 0.25 },
  ])
})

it('gives gold in the unit of the market', () => {
  expect(goldPerUnit(0.01, 'IN')).toEqual({ amount: 0.01, unit: 'gram' })
  const { amount, unit } = goldPerUnit(31.1034768, 'US')
  expect(unit).toBe('ounce')
  expect(amount).toBeCloseTo(1)
})
