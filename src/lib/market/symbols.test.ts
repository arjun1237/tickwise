import { expect, it } from 'vitest'

import { markets } from './markets'
import { parseSymbol } from './symbols'

it.each([
  ['NSE:M&M', { prefix: 'NSE', ticker: 'M&M', market: 'IN' }],
  ['NASDAQ:AAPL', { prefix: 'NASDAQ', ticker: 'AAPL', market: 'US' }],
])('reads %s', (symbol, parts) => {
  expect(parseSymbol(symbol)).toEqual(parts)
})

it.each(['RELIANCE', 'LSE:VOD', 'NSE:', 'nse:tcs', 'NSE:TCS '])('rejects "%s"', (symbol) => {
  expect(() => parseSymbol(symbol)).toThrow()
})

it('lists each index under its own market', () => {
  for (const market of ['IN', 'US'] as const) {
    for (const { symbol } of markets[market].indices) {
      expect(parseSymbol(symbol).market).toBe(market)
    }
  }
})
