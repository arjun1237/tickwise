import {
  queryOptions,
  useSuspenseQueries,
  useSuspenseQuery,
  type UseSuspenseQueryResult,
} from '@tanstack/react-query'
import { z } from 'zod'

import { get } from '@/data/api/client'
import { endpoints } from '@/data/api/endpoints'
import {
  trustFactsSchema,
  trustProfileSchema,
  type Market,
  type TrustProfile,
} from '@/lib/schemas/market-data'

export const trustProfileQuery = (symbol: string) =>
  queryOptions({
    queryKey: ['trust', symbol],
    queryFn: ({ signal }) => get(endpoints.trust, [['symbol', symbol]], trustProfileSchema, signal),
    staleTime: 60 * 60_000, // A few payouts a year at most, or one a month
  })

/** What to filter and compare by, for every REIT and InvIT of a market. */
export const trustFactsQuery = (market: Market) =>
  queryOptions({
    queryKey: ['trusts', market],
    queryFn: ({ signal }) =>
      get(endpoints.trusts, [['market', market]], z.array(trustFactsSchema), signal),
    staleTime: 60 * 60_000, // Like the profiles
  })

/** What a REIT or an InvIT owns and has paid out. */
export const useTrustProfile = (symbol: string) => useSuspenseQuery(trustProfileQuery(symbol)).data

const dataOf = (results: UseSuspenseQueryResult<TrustProfile>[]) => results.map(({ data }) => data)

/** The same for several of them, in their order. */
export const useTrustProfiles = (symbols: string[]) =>
  useSuspenseQueries({ queries: symbols.map(trustProfileQuery), combine: dataOf })

/** What every REIT and InvIT of a market owns and has paid out lately. */
export const useTrustFacts = (market: Market) => useSuspenseQuery(trustFactsQuery(market)).data
