import type { Market, Stock } from '@/lib/schemas/market-data'

import { parseSymbol, symbolPattern } from './symbols'

/** More lines than this are hard to tell apart. */
export const MOST_COMPARED = 5

/** The symbols in a shared address, such as `NSE:TCS,NSE:INFY`, without any that can't be used. */
export function parseSelection(text: unknown): string[] {
  if (typeof text !== 'string') return []
  const symbols = text
    .split(',')
    .map((symbol) => symbol.trim().toUpperCase())
    .filter((symbol) => symbolPattern.test(symbol))
  return [...new Set(symbols)].slice(0, MOST_COMPARED)
}

export const formatSelection = (symbols: string[]) => symbols.join(',')

/**
 * Only the symbols from the market of the first one. Prices in other currencies, and what is
 * usual in another country, don't compare fairly.
 */
export function keepOneMarket(symbols: string[]) {
  const market: Market | undefined = symbols[0] ? parseSymbol(symbols[0]).market : undefined
  const isKept = (symbol: string) => parseSymbol(symbol).market === market
  return { market, kept: symbols.filter(isKept), others: symbols.filter((s) => !isKept(s)) }
}

/**
 * The two stocks of a battle: the wanted ones if both are compared, or else the first two.
 * Nothing with fewer than two stocks.
 */
export function choosePair(wanted: string[], symbols: string[]): [string, string] | null {
  const [first, second] =
    wanted.length === 2 && wanted.every((s) => symbols.includes(s)) ? wanted : symbols
  return first && second ? [first, second] : null
}

/** Which stock has which colour. `null` is a free one. */
export type Slots = readonly (string | null)[]

/**
 * Gives each stock a colour and lets those already shown keep theirs, so removing one doesn't
 * change the others. Returns the same slots if nothing changed.
 */
export function assignSlots(slots: Slots, symbols: string[]): Slots {
  const next = Array.from({ length: MOST_COMPARED }, (_, i) => {
    const symbol = slots[i]
    return symbol && symbols.includes(symbol) ? symbol : null
  })
  for (const symbol of symbols) {
    if (!next.includes(symbol)) next[next.indexOf(null)] = symbol
  }
  return next.every((symbol, i) => symbol === slots[i]) ? slots : next
}

const SUGGESTED = 4

/** Companies in the same sector and market as the first stock. */
export function suggestCompanies(selected: Stock[], stocks: Stock[]): Stock[] {
  const [first] = selected
  if (!first) return []
  return stocks
    .filter(
      ({ symbol, sector, market }) =>
        sector === first.sector &&
        market === first.market &&
        !selected.some((stock) => stock.symbol === symbol),
    )
    .slice(0, SUGGESTED)
}
