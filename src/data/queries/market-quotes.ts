import { useSuspenseQuery } from '@tanstack/react-query'

import type { Market } from '@/lib/schemas/market-data'

import { useLiveQuotes } from './quotes'
import { stocksQuery } from './stocks'

/** Every stock of a market with its live quote. */
export function useMarketQuotes(market: Market) {
  const { data: stocks } = useSuspenseQuery(stocksQuery(market))
  const quotes = useLiveQuotes(stocks.map(({ symbol }) => symbol))
  return stocks.map((stock, i) => ({ stock, quote: quotes[i]! }))
}
