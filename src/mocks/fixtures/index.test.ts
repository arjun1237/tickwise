import { describe, expect, it } from 'vitest'

import { parseSymbol } from '@/lib/market/symbols'

import { instruments, listInstruments, stocks } from './index'

describe('fixtures', () => {
  it('has 30 stocks per market, and no symbol twice', () => {
    expect(stocks.filter(({ market }) => market === 'IN')).toHaveLength(30)
    expect(stocks.filter(({ market }) => market === 'US')).toHaveLength(30)
    expect(new Set(instruments.map(({ symbol }) => symbol)).size).toBe(instruments.length)
  })

  it('lists each instrument under the market its symbol belongs to', () => {
    for (const { symbol, market } of instruments) expect(parseSymbol(symbol).market).toBe(market)
  })
})

describe('listInstruments', () => {
  it('gives only the types asked for, main indices first', () => {
    expect(listInstruments('IN', ['index']).map(({ name }) => name)).toEqual([
      'NIFTY 50',
      'SENSEX',
      'NIFTY Bank',
    ])
    expect(listInstruments('IN', ['stock']).every(({ type }) => type === 'stock')).toBe(true)
    expect(listInstruments('US', ['index', 'stock'])).toHaveLength(33)
  })

  it('gives every type if none is asked for', () => {
    const types = new Set(listInstruments('IN', []).map(({ type }) => type))
    expect(types).toEqual(new Set(['index', 'stock', 'etf', 'trust']))
  })

  it("leaves out the simulator's price levels", () => {
    expect(listInstruments('IN', []).some((instrument) => 'basePrice' in instrument)).toBe(false)
  })
})
