import { queryOptions, useSuspenseQuery } from '@tanstack/react-query'

import { get } from '@/data/api/client'
import { endpoints } from '@/data/api/endpoints'
import { etfProfileSchema } from '@/lib/schemas/market-data'

const etfProfileQuery = (symbol: string) =>
  queryOptions({
    queryKey: ['etf', symbol],
    queryFn: ({ signal }) => get(endpoints.etf, [['symbol', symbol]], etfProfileSchema, signal),
    refetchInterval: 5 * 60_000, // Only the weights change, when a new session opens
  })

/** What an ETF follows, holds and charges. */
export const useEtfProfile = (symbol: string) => useSuspenseQuery(etfProfileQuery(symbol)).data
