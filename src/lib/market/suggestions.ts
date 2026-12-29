import type { Instrument, Quote } from '@/lib/schemas/market-data'

/** Most rows in a list of suggestions, and most of one type. */
export const MOST_SUGGESTED = 8
export const MOST_OF_TYPE = 5

/**
 * How far up an instrument belongs among those of its type: a company by what it is worth, and an
 * ETF or a trust by the money that changed hands in the session, as their size isn't known. Company
 * values are from the previous close, so they don't move during the day.
 */
const weigh = (instrument: Instrument, quote: Quote) =>
  instrument.type === 'stock'
    ? instrument.sharesOutstanding * quote.previousClose
    : quote.volume * quote.price

/** Instruments of one type, the top ones first. Those without a quote come last. */
export function rankInstruments(instruments: Instrument[], quotes: Quote[]) {
  const quoteOf = new Map(quotes.map((quote) => [quote.symbol, quote]))
  return instruments
    .map((instrument) => {
      const quote = quoteOf.get(instrument.symbol)
      return { instrument, weight: quote ? weigh(instrument, quote) : -1 }
    })
    .sort((a, b) => b.weight - a.weight)
    .map(({ instrument }) => instrument)
}

/**
 * The top few of each type, in the order of the types. The types take turns until the list is full,
 * so each has about as many. One with nothing left to suggest is missing from the answer.
 */
export function suggestInstruments(rankedByType: Instrument[][], exclude: string[] = []) {
  const offered = rankedByType
    .map((ranked) => ranked.filter(({ symbol }) => !exclude.includes(symbol)))
    .filter((ranked) => ranked.length > 0)
  const groups = offered.map((): Instrument[] => [])
  let left = MOST_SUGGESTED
  for (let turn = 0; turn < MOST_OF_TYPE; turn++) {
    offered.forEach((ranked, i) => {
      const next = ranked[turn]
      if (!next || left === 0) return
      groups[i]!.push(next)
      left--
    })
  }
  return groups
}
