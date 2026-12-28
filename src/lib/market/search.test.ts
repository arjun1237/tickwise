import { describe, expect, it } from 'vitest'

import type { Instrument, Stock } from '@/lib/schemas/market-data'

import { searchInstruments } from './search'

const stock = (symbol: string, name: string, market: Stock['market']): Stock => ({
  type: 'stock',
  symbol,
  name,
  market,
  sector: 'Technology',
  sharesOutstanding: 1,
})
const stocks = [
  stock('NSE:HDFCBANK', 'HDFC Bank', 'IN'),
  stock('NSE:TCS', 'Tata Consultancy Services', 'IN'),
  stock('NSE:TATASTEEL', 'Tata Steel', 'IN'),
  stock('NSE:M&M', 'Mahindra & Mahindra', 'IN'),
  stock('NYSE:BAC', 'Bank of America', 'US'),
  stock('NYSE:T', 'AT&T', 'US'),
]
const indices: Instrument[] = [
  { type: 'index', symbol: 'NSE:NIFTY', name: 'NIFTY 50', market: 'IN' },
  { type: 'index', symbol: 'NSE:BANKNIFTY', name: 'NIFTY Bank', market: 'IN' },
  { type: 'index', symbol: 'SP:SPX', name: 'S&P 500', market: 'US' },
]
const search = (text: string, market: Stock['market'] = 'IN', limit?: number) =>
  searchInstruments(stocks, text, market, limit).map(({ symbol }) => symbol)

describe('searchInstruments', () => {
  it.each([
    ['a ticker', 'tcs', ['NSE:TCS']],
    ['a full symbol', 'nse:m&m', ['NSE:M&M']],
    ['a later word of the name', 'consultancy', ['NSE:TCS']],
    ['extra spaces', '  tata   steel ', ['NSE:TATASTEEL']],
    ['nothing typed', '  ', []],
    ['no match', 'zzz', []],
  ])('finds by %s', (_, text, expected) => {
    expect(search(text)).toEqual(expected)
  })

  it('puts an exact ticker first, even from the other market', () => {
    expect(search('t')[0]).toBe('NYSE:T')
  })

  it('puts the start of a name before a later word', () => {
    expect(search('bank')).toEqual(['NYSE:BAC', 'NSE:HDFCBANK'])
  })

  it('breaks ties with the selected market', () => {
    const twins = [stock('NSE:ABC', 'Abc', 'IN'), stock('NYSE:ABC', 'Abc', 'US')]
    expect(searchInstruments(twins, 'abc', 'US')[0]?.market).toBe('US')
  })

  it.each([
    ['nifty', ['NSE:NIFTY', 'NSE:BANKNIFTY']],
    ['nifty50', ['NSE:NIFTY']],
    ['sp500', ['SP:SPX']],
    ['&', ['NSE:M&M', 'NYSE:T', 'SP:SPX']],
  ])('finds indices by "%s"', (text, expected) => {
    const found = searchInstruments([...stocks, ...indices], text, 'IN')
    expect(found.map(({ symbol }) => symbol)).toEqual(expected)
  })

  it.each(['REIT', 'reits'])('finds a type by its name, such as "%s"', (text) => {
    const trusts: Instrument[] = [
      { type: 'trust', kind: 'reit', symbol: 'NYSE:PLD', name: 'Prologis', market: 'US' },
      { type: 'trust', kind: 'reit', symbol: 'NSE:EMBASSY', name: 'Embassy REIT', market: 'IN' },
      { type: 'trust', kind: 'invit', symbol: 'NSE:PGINVIT', name: 'PowerGrid', market: 'IN' },
    ]
    const found = searchInstruments([...stocks, ...trusts], text, 'IN')
    expect(found.map(({ symbol }) => symbol).sort()).toEqual(['NSE:EMBASSY', 'NYSE:PLD'])
  })

  it('stops at the limit', () => {
    expect(search('a', 'IN', 2)).toHaveLength(2)
  })
})
