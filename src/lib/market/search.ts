import type { Market, Stock } from '@/lib/schemas/market-data'

import { parseSymbol } from './symbols'

/** How well a stock matches, 0 being best, or undefined if it doesn't. */
function rank({ symbol, name }: Stock, query: string) {
  const ticker = parseSymbol(symbol).ticker.toLowerCase()
  const lowerName = name.toLowerCase()
  if (ticker === query || symbol.toLowerCase() === query) return 0
  if (ticker.startsWith(query)) return 1
  if (lowerName.startsWith(query)) return 2
  if (lowerName.includes(` ${query}`)) return 3
  if (ticker.includes(query) || lowerName.includes(query)) return 4
  return undefined
}

/** Stocks that match by ticker or name, best first. Equal matches put `market` first. */
export function searchStocks(stocks: Stock[], text: string, market: Market, limit = 8) {
  const query = text.trim().toLowerCase().replace(/\s+/g, ' ')
  if (!query) return []
  return stocks
    .flatMap((stock) => {
      const score = rank(stock, query)
      return score === undefined
        ? []
        : [{ stock, score: score + (stock.market === market ? 0 : 0.5) }]
    })
    .sort((a, b) => a.score - b.score)
    .slice(0, limit)
    .map(({ stock }) => stock)
}
