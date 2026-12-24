import { queryOptions } from '@tanstack/react-query'

import { get } from '@/data/api/client'
import { endpoints } from '@/data/api/endpoints'
import { fundamentalsSchema } from '@/lib/schemas/fundamentals'

export const fundamentalsQuery = (symbol: string) =>
  queryOptions({
    queryKey: ['fundamentals', symbol],
    queryFn: ({ signal }) =>
      get(endpoints.fundamentals, [['symbol', symbol]], fundamentalsSchema, signal),
    staleTime: 60 * 60_000, // Accounts change once a year, sector medians drift with prices
  })
