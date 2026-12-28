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
  etfFactsSchema,
  etfProfileSchema,
  type EtfProfile,
  type Market,
} from '@/lib/schemas/market-data'

const etfProfileQuery = (symbol: string) =>
  queryOptions({
    queryKey: ['etf', symbol],
    queryFn: ({ signal }) => get(endpoints.etf, [['symbol', symbol]], etfProfileSchema, signal),
    refetchInterval: 5 * 60_000, // Only the weights change, when a new session opens
  })

/** The figures to filter by, for every ETF of a market. */
export const etfFactsQuery = (market: Market) =>
  queryOptions({
    queryKey: ['etfs', market],
    queryFn: ({ signal }) =>
      get(endpoints.etfs, [['market', market]], z.array(etfFactsSchema), signal),
    refetchInterval: 5 * 60_000, // Like the profiles
  })

/** What an ETF follows, holds and charges. */
export const useEtfProfile = (symbol: string) => useSuspenseQuery(etfProfileQuery(symbol)).data

const dataOf = (results: UseSuspenseQueryResult<EtfProfile>[]) => results.map(({ data }) => data)

/** The same for several ETFs, in their order. */
export const useEtfProfiles = (symbols: string[]) =>
  useSuspenseQueries({ queries: symbols.map(etfProfileQuery), combine: dataOf })

/** A few figures of every ETF of a market. */
export const useEtfFacts = (market: Market) => useSuspenseQuery(etfFactsQuery(market)).data
