import type { Etf, EtfFacts, Stock } from '@/lib/schemas/market-data'

import { parseSymbol, symbolPattern } from './symbols'

/** The types that can be compared, each with its own kind. */
export const comparedTypes = ['stock', 'etf'] as const
export type ComparedType = (typeof comparedTypes)[number]
export type Comparable = Stock | Etf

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

export interface Selection {
  /** What is compared: all of one type and one market */
  kept: string[]
  /** Not a stock or an ETF that Tickwise covers */
  unknown: string[]
  otherMarket: string[]
  /** In the right market, but a stock among ETFs or the other way round */
  otherType: string[]
}

/**
 * The first covered symbol sets the market and the type. Prices in other currencies, and what is
 * usual in another country, don't compare fairly, and a fund has no figures of a company.
 */
export function sortSelection(symbols: string[], covered: Comparable[]): Selection {
  const typeOf = new Map(covered.map(({ symbol, type }) => [symbol, type]))
  const known = symbols.filter((symbol) => typeOf.has(symbol))
  const [first] = known
  const isSameMarket = (symbol: string) => parseSymbol(symbol).market === parseSymbol(first!).market
  const isSameType = (symbol: string) => typeOf.get(symbol) === typeOf.get(first!)
  const ofMarket = known.filter(isSameMarket)
  return {
    kept: ofMarket.filter(isSameType),
    unknown: symbols.filter((symbol) => !typeOf.has(symbol)),
    otherMarket: known.filter((symbol) => !isSameMarket(symbol)),
    otherType: ofMarket.filter((symbol) => !isSameType(symbol)),
  }
}

/**
 * The two to look at closely: the wanted ones if both are compared, or else the first two.
 * Nothing with fewer than two.
 */
export function choosePair(wanted: string[], symbols: string[]): [string, string] | null {
  const [first, second] =
    wanted.length === 2 && wanted.every((s) => symbols.includes(s)) ? wanted : symbols
  return first && second ? [first, second] : null
}

/** Which stock or ETF has which colour. `null` is a free one. */
export type Slots = readonly (string | null)[]

/**
 * Gives each one a colour and lets those already shown keep theirs, so removing one doesn't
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

/**
 * ETFs to add to the ones that are compared. Those that follow the same thing as the first one
 * come alone, as only their fees differ. Without any, all others of its market.
 */
export function suggestEtfs(selected: Etf[], etfs: Etf[], facts: EtfFacts[]) {
  const [first] = selected
  if (!first) return { follows: null, etfs: [] }
  const tracksOf = (symbol: string) => facts.find((fact) => fact.symbol === symbol)?.tracks.name
  const follows = tracksOf(first.symbol)
  const others = etfs.filter(
    ({ symbol, market }) =>
      market === first.market && !selected.some((etf) => etf.symbol === symbol),
  )
  const same = follows ? others.filter(({ symbol }) => tracksOf(symbol) === follows) : []
  return same.length > 0 && follows
    ? { follows, etfs: same.slice(0, SUGGESTED) }
    : { follows: null, etfs: others.slice(0, SUGGESTED) }
}
