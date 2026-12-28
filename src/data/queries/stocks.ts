import { useSuspenseQueries, type UseSuspenseQueryResult } from '@tanstack/react-query'

import { marketSchema, type Market, type Stock } from '@/lib/schemas/market-data'

import { instrumentsQuery } from './instruments'

export const stocksQuery = (market: Market) => instrumentsQuery(market, 'stock')

const allOf = (results: UseSuspenseQueryResult<Stock[]>[]) => results.flatMap(({ data }) => data)

/** Every stock of both markets. */
export const useAllStocks = () =>
  useSuspenseQueries({ queries: marketSchema.options.map(stocksQuery), combine: allOf })
