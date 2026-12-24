import { queryOptions, useSuspenseQuery } from '@tanstack/react-query'

import { get } from '@/data/api/client'
import { endpoints } from '@/data/api/endpoints'
import { marketDaySchema, type Market } from '@/lib/schemas/market-data'

const dayQuery = (market: Market) =>
  queryOptions({
    queryKey: ['day', market],
    queryFn: ({ signal }) => get(endpoints.day, [['market', market]], marketDaySchema, signal),
    refetchInterval: 60_000,
  })

/** How every stock of a market moved through the latest session. */
export const useMarketDay = (market: Market) => useSuspenseQuery(dayQuery(market)).data
