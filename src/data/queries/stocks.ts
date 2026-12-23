import { queryOptions } from '@tanstack/react-query'
import { z } from 'zod'

import { get } from '@/data/api/client'
import { endpoints } from '@/data/api/endpoints'
import { stockSchema, type Market } from '@/lib/schemas/market-data'

export const stocksQuery = (market: Market) =>
  queryOptions({
    queryKey: ['stocks', market],
    queryFn: ({ signal }) =>
      get(endpoints.stocks, [['market', market]], z.array(stockSchema), signal),
    staleTime: Infinity, // The list doesn't change during a visit
  })
