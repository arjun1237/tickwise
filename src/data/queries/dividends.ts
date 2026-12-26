import {
  queryOptions,
  useSuspenseQueries,
  type UseSuspenseQueryResult,
} from '@tanstack/react-query'
import { z } from 'zod'

import { get } from '@/data/api/client'
import { endpoints } from '@/data/api/endpoints'
import { dividendSchema, type Dividend } from '@/lib/schemas/fundamentals'

export const dividendsQuery = (symbol: string) =>
  queryOptions({
    queryKey: ['dividends', symbol],
    queryFn: ({ signal }) =>
      get(endpoints.dividends, [['symbol', symbol]], z.array(dividendSchema), signal),
    staleTime: 60 * 60_000, // A few payments a year at most
  })

const dataOf = (results: UseSuspenseQueryResult<Dividend[]>[]) => results.map(({ data }) => data)

/** The past dividends of several stocks, each oldest first. */
export const useDividends = (symbols: string[]) =>
  useSuspenseQueries({ queries: symbols.map(dividendsQuery), combine: dataOf })
