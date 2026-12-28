import { queryOptions, useSuspenseQuery } from '@tanstack/react-query'
import { z } from 'zod'

import { get } from '@/data/api/client'
import { endpoints } from '@/data/api/endpoints'
import type { Market } from '@/lib/schemas/market-data'
import { newsStorySchema } from '@/lib/schemas/news'

const REFRESH = 5 * 60_000

const newsQuery = (by: 'market' | 'symbol', value: string) =>
  queryOptions({
    queryKey: ['news', by, value],
    queryFn: ({ signal }) => get(endpoints.news, [[by, value]], z.array(newsStorySchema), signal),
    refetchInterval: REFRESH,
  })

/** The latest stories about a market, newest first. */
export const useMarketNews = (market: Market) => useSuspenseQuery(newsQuery('market', market)).data

export const newsAboutQuery = (symbol: string) => newsQuery('symbol', symbol)

/** The latest stories about a company, an index or an ETF, newest first. */
export const useNewsAbout = (symbol: string) => useSuspenseQuery(newsAboutQuery(symbol)).data
