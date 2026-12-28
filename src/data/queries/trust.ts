import { queryOptions, useSuspenseQuery } from '@tanstack/react-query'
import { z } from 'zod'

import { get } from '@/data/api/client'
import { endpoints } from '@/data/api/endpoints'
import { trustFactsSchema, trustProfileSchema, type Market } from '@/lib/schemas/market-data'

export const trustProfileQuery = (symbol: string) =>
  queryOptions({
    queryKey: ['trust', symbol],
    queryFn: ({ signal }) => get(endpoints.trust, [['symbol', symbol]], trustProfileSchema, signal),
    staleTime: 60 * 60_000, // A few payouts a year at most, or one a month
  })

/** The figures to filter by, for every REIT and InvIT of a market. */
export const trustFactsQuery = (market: Market) =>
  queryOptions({
    queryKey: ['trusts', market],
    queryFn: ({ signal }) =>
      get(endpoints.trusts, [['market', market]], z.array(trustFactsSchema), signal),
    staleTime: 60 * 60_000, // Like the profiles
  })

/** What a REIT or an InvIT owns and has paid out. */
export const useTrustProfile = (symbol: string) => useSuspenseQuery(trustProfileQuery(symbol)).data
