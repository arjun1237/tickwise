import { useQueries } from '@tanstack/react-query'

import { stocksQuery } from '@/data/queries/stocks'
import { parseSymbol } from '@/lib/market/symbols'

/** The names of companies, or their symbols while the names load. */
export function useNames(symbols: string[]) {
  const markets = [...new Set(symbols.map((symbol) => parseSymbol(symbol).market))]
  const lists = useQueries({ queries: markets.map(stocksQuery) })
  const stocks = lists.flatMap(({ data }) => data ?? [])
  return (symbol: string) => stocks.find((stock) => stock.symbol === symbol)?.name ?? symbol
}
