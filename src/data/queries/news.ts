import { queryOptions, useQuery, useSuspenseQuery } from '@tanstack/react-query'
import { z } from 'zod'

import { get } from '@/data/api/client'
import { endpoints } from '@/data/api/endpoints'
import type { Market } from '@/lib/schemas/market-data'
import { newsStorySchema } from '@/lib/schemas/news'

import { candlesQuery, useCandleUpdates } from './candles'

const REFRESH = 5 * 60_000

const newsQuery = (by: 'market' | 'symbol', value: string) =>
  queryOptions({
    queryKey: ['news', by, value],
    queryFn: ({ signal }) => get(endpoints.news, [[by, value]], z.array(newsStorySchema), signal),
    refetchInterval: REFRESH,
  })

/** The latest stories about a market, newest first. */
export const useMarketNews = (market: Market) => useSuspenseQuery(newsQuery('market', market)).data

/** The latest stories about a company, newest first. */
export const useCompanyNews = (symbol: string) => useSuspenseQuery(newsQuery('symbol', symbol)).data

/** Daily candles, or none while they load or can't be loaded. Never holds up the stories. */
export function useCandlesForNews(symbol: string) {
  const { data } = useQuery(candlesQuery(symbol, '1D'))
  useCandleUpdates(symbol, '1D')
  return data
}
