import type { Market } from '@/lib/schemas/market-data'

/** Every symbol prefix. `SP` and `DJ` publish indices rather than run an exchange. */
const prefixes = {
  NSE: 'IN',
  BSE: 'IN',
  NYSE: 'US',
  NASDAQ: 'US',
  SP: 'US',
  DJ: 'US',
} as const satisfies Record<string, Market>

export type SymbolPrefix = keyof typeof prefixes

/** A prefix and a ticker, such as `NSE:RELIANCE`, `NSE:M&M` or `NASDAQ:AAPL`. */
export const symbolPattern = new RegExp(`^(${Object.keys(prefixes).join('|')}):([A-Z0-9&.-]+)$`)

/** Reads a symbol from an address, or undefined if it isn't one. */
export const toSymbol = (value: unknown) =>
  typeof value === 'string' && symbolPattern.test(value) ? value : undefined

export function parseSymbol(symbol: string) {
  const match = symbolPattern.exec(symbol)
  if (!match) throw new Error(`Not a symbol: ${symbol}`)
  const prefix = match[1] as SymbolPrefix
  return { prefix, ticker: match[2]!, market: prefixes[prefix] }
}
