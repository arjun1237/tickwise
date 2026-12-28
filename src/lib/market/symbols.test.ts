import { expect, it } from 'vitest'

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
