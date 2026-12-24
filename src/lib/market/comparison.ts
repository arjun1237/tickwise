import type { Stock } from '@/lib/schemas/market-data'

import { symbolPattern } from './symbols'

/** More lines than this are hard to tell apart. */
export const MOST_COMPARED = 5

/** The symbols in a shared address, such as `NSE:TCS,NYSE:ACN`, without any that can't be used. */
export function parseSelection(text: unknown): string[] {
  if (typeof text !== 'string') return []
  const symbols = text
    .split(',')
    .map((symbol) => symbol.trim().toUpperCase())
    .filter((symbol) => symbolPattern.test(symbol))
  return [...new Set(symbols)].slice(0, MOST_COMPARED)
}

export const formatSelection = (symbols: string[]) => symbols.join(',')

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

/** From the market of the first stock, and from the other one */
const SUGGESTED = { same: 3, other: 2 }

/** Companies in the same sector as the first stock, from its own market and the other one. */
export function suggestCompanies(selected: Stock[], stocks: Stock[]): Stock[] {
  const [first] = selected
  if (!first) return []
  const similar = stocks.filter(
    ({ symbol, sector }) =>
      sector === first.sector && !selected.some((stock) => stock.symbol === symbol),
  )
  return [
    ...similar.filter(({ market }) => market === first.market).slice(0, SUGGESTED.same),
    ...similar.filter(({ market }) => market !== first.market).slice(0, SUGGESTED.other),
  ]
}
