import { queryOptions, useSuspenseQuery } from '@tanstack/react-query'

import { get } from '@/data/api/client'
import { endpoints } from '@/data/api/endpoints'
import { trustProfileSchema } from '@/lib/schemas/market-data'

export const trustProfileQuery = (symbol: string) =>
  queryOptions({
    queryKey: ['trust', symbol],
    queryFn: ({ signal }) => get(endpoints.trust, [['symbol', symbol]], trustProfileSchema, signal),
    staleTime: 60 * 60_000, // A few payouts a year at most, or one a month
  })

/** What a REIT or an InvIT owns and has paid out. */
export const useTrustProfile = (symbol: string) => useSuspenseQuery(trustProfileQuery(symbol)).data
