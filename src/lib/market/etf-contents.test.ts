import { expect, it } from 'vitest'

import type { Etf, EtfFacts, Sector, Stock } from '@/lib/schemas/market-data'

import { goldPerUnit, sectorWeights, trackersOf } from './etf-contents'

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

it('lists the ETFs of an index, the lowest fee first', () => {
  const etf = (symbol: string): Etf => ({ type: 'etf', symbol, name: symbol, market: 'US' })
  const fact = (symbol: string, index: string | null, yearlyFee: number): EtfFacts => ({
    symbol,
    tracks: { name: 'Index', symbol: index },
    yearlyFee,
    holds: null,
    companies: null,
  })
  const etfs = ['NYSE:SPY', 'NYSE:VOO', 'NYSE:DIA', 'NYSE:NEW'].map(etf)
  const facts = [
    fact('NYSE:SPY', 'SP:SPX', 0.0009),
    fact('NYSE:VOO', 'SP:SPX', 0.0003),
    fact('NYSE:DIA', null, 0.0016),
  ]
  expect(trackersOf('SP:SPX', etfs, facts)).toEqual([
    { etf: etfs[1], yearlyFee: 0.0003 },
    { etf: etfs[0], yearlyFee: 0.0009 },
  ])
})
