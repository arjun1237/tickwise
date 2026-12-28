import { queryOptions, useSuspenseQuery } from '@tanstack/react-query'

import { get } from '@/data/api/client'
import { endpoints } from '@/data/api/endpoints'
import { indexMembers } from '@/lib/market/index-moves'
import { indexCompaniesSchema, type MarketIndex } from '@/lib/schemas/market-data'

import { useMarketQuotes } from './market-quotes'
import { useLiveQuotes } from './quotes'

const indexCompaniesQuery = (symbol: string) =>
  queryOptions({
    queryKey: ['index-companies', symbol],
    queryFn: ({ signal }) =>
      get(endpoints.indexCompanies, [['symbol', symbol]], indexCompaniesSchema, signal),
    refetchInterval: 5 * 60_000, // Only changes when a new session opens
  })

/** The covered companies of an index, with their weights and what each did to it today. */
export function useIndexMembers({ symbol, market }: MarketIndex) {
  const { data } = useSuspenseQuery(indexCompaniesQuery(symbol))
  const rows = useMarketQuotes(market)
  const quote = useLiveQuotes([symbol])[0]!
  return { ...data, quote, members: indexMembers(data, rows, quote) }
}
