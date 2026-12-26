import { useSuspenseQuery } from '@tanstack/react-query'

import { stocksQuery } from '@/data/queries/stocks'
import { parseSymbol } from '@/lib/market/symbols'

/** A stock by its symbol, or undefined if Tickwise doesn't cover it. */
export function useStock(symbol: string) {
  const { data: stocks } = useSuspenseQuery(stocksQuery(parseSymbol(symbol).market))
  return stocks.find((stock) => stock.symbol === symbol)
}
