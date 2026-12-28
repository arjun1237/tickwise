import type { Instrument, Market } from '@/lib/schemas/market-data'

import { typeLabel } from './instruments'
import { parseSymbol } from './symbols'

/** Without spaces and signs, as in "nifty50" for NIFTY 50 or "sp500" for S&P 500. */
const squeeze = (text: string) => text.replace(/[^a-z0-9]/g, '')

/** How well an instrument matches, 0 being best, or undefined if it doesn't. */
function rank(instrument: Instrument, query: string) {
  const { symbol, name } = instrument
  const ticker = parseSymbol(symbol).ticker.toLowerCase()
  const lowerName = name.toLowerCase()
  if (ticker === query || symbol.toLowerCase() === query) return 0
  if (ticker.startsWith(query)) return 1
  if (lowerName.startsWith(query)) return 2
  if (lowerName.includes(` ${query}`)) return 3
  if (ticker.includes(query) || lowerName.includes(query)) return 4
  const squeezed = squeeze(query)
  if (squeezed && squeeze(lowerName).startsWith(squeezed)) return 5
  // "REIT" or "REITs" finds those without the word in their name
  if (query.replace(/s$/, '') === typeLabel(instrument).toLowerCase()) return 6
  return undefined
}

/**
 * Instruments that match by ticker, name or type, best first. Equal matches put `market` first, and
 * then keep their order.
 */
export function searchInstruments(
  instruments: Instrument[],
  text: string,
  market: Market,
  limit = 8,
) {
  const query = text.trim().toLowerCase().replace(/\s+/g, ' ')
  if (!query) return []
  return instruments
    .flatMap((instrument) => {
      const score = rank(instrument, query)
      return score === undefined
        ? []
        : [{ instrument, score: score + (instrument.market === market ? 0 : 0.5) }]
    })
    .sort((a, b) => a.score - b.score)
    .slice(0, limit)
    .map(({ instrument }) => instrument)
}
