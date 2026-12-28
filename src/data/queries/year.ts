import { queryOptions, useQuery, useSuspenseQuery } from '@tanstack/react-query'

import { get } from '@/data/api/client'
import { endpoints } from '@/data/api/endpoints'
import { unusualMoves, withYear, type UnusualMove } from '@/lib/market/past-year'
import { marketYearSchema, type Market } from '@/lib/schemas/market-data'
import type { ScreenedType } from '@/lib/screener/filters'

import { useMarketQuotes } from './market-quotes'

export const yearQuery = (market: Market, type: ScreenedType = 'stock') =>
  queryOptions({
    queryKey: ['year', market, type],
    queryFn: ({ signal }) =>
      get(
        endpoints.year,
        [
          ['market', market],
          ['type', type],
        ],
        marketYearSchema,
        signal,
      ),
    refetchInterval: 5 * 60_000, // Only changes when a new session opens
  })

/** Every stock of a market with its live quote and the year before today. */
export function useMarketYear(market: Market) {
  const { data: year } = useSuspenseQuery(yearQuery(market))
  const rows = useMarketQuotes(market)
  return { year, rows: withYear(rows, year) }
}

/**
 * Today's moves that are rare for their stock, by symbol. An extra to lists that work without
 * it, so it is empty while the history loads and if that fails.
 */
export function useUnusualMoves(market: Market): Map<string, UnusualMove> {
  const { data: year } = useQuery(yearQuery(market))
  const rows = useMarketQuotes(market)
  return year ? unusualMoves(withYear(rows, year), year.times) : new Map<string, UnusualMove>()
}
