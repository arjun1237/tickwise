import {
  queryOptions,
  useSuspenseQueries,
  type UseSuspenseQueryResult,
} from '@tanstack/react-query'
import { z } from 'zod'

import { get } from '@/data/api/client'
import { endpoints } from '@/data/api/endpoints'
import { marketSchema, stockSchema, type Market, type Stock } from '@/lib/schemas/market-data'

export const stocksQuery = (market: Market) =>
  queryOptions({
    queryKey: ['stocks', market],
    queryFn: ({ signal }) =>
      get(endpoints.stocks, [['market', market]], z.array(stockSchema), signal),
    staleTime: Infinity, // The list doesn't change during a visit
  })

const allOf = (results: UseSuspenseQueryResult<Stock[]>[]) => results.flatMap(({ data }) => data)

/** Every stock of both markets. */
export const useAllStocks = () =>
  useSuspenseQueries({ queries: marketSchema.options.map(stocksQuery), combine: allOf })
