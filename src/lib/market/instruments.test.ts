import { describe, expect, it } from 'vitest'

import { instrumentSchema, type Instrument } from '@/lib/schemas/market-data'

import { pageOf, termsOfIndex, typeLabel } from './instruments'

const instruments: Instrument[] = [
  { type: 'index', symbol: 'NSE:NIFTY', name: 'NIFTY 50', market: 'IN' },
  {
    type: 'stock',
    symbol: 'NSE:TCS',
    name: 'Tata Consultancy Services',
    market: 'IN',
    sector: 'Technology',
    sharesOutstanding: 1,
  },
  { type: 'etf', symbol: 'NSE:GOLDBEES', name: 'Gold ETF', market: 'IN' },
  { type: 'trust', kind: 'reit', symbol: 'NSE:EMBASSY', name: 'Embassy', market: 'IN' },
  { type: 'trust', kind: 'invit', symbol: 'NSE:PGINVIT', name: 'PowerGrid', market: 'IN' },
]

describe('instrumentSchema', () => {
  it.each(instruments)('reads $symbol', (instrument) => {
    expect(instrumentSchema.parse(instrument)).toEqual(instrument)
  })

  it.each([
    ['no type', { symbol: 'NSE:TCS', name: 'TCS', market: 'IN' }],
    ['an unknown type', { type: 'fund', symbol: 'NSE:X', name: 'X', market: 'IN' }],
    ['a stock without a sector', { type: 'stock', symbol: 'NSE:X', name: 'X', market: 'IN' }],
    ['a trust of no kind', { type: 'trust', symbol: 'NSE:X', name: 'X', market: 'IN' }],
  ])('rejects %s', (_, value) => {
    expect(instrumentSchema.safeParse(value).success).toBe(false)
  })
})

it('names each type', () => {
  expect(instruments.map(typeLabel)).toEqual(['Index', 'Stock', 'ETF', 'REIT', 'InvIT'])
})

it('explains an index by its own term if it has one', () => {
  expect(termsOfIndex('NSE:NIFTY')).toEqual(['nifty', 'index'])
  expect(termsOfIndex('NSE:NEW')).toEqual(['index'])
})

it('leads what was saved without a type to the page of a stock', () => {
  expect(pageOf({ symbol: 'NSE:TCS' }).to).toBe('/stocks/$symbol')
  expect(pageOf({ symbol: 'NSE:NIFTY', type: 'index' })).toEqual({
    to: '/indices/$index',
    params: { index: 'NSE:NIFTY' },
  })
})
