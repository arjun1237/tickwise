import {
  queryOptions,
  useSuspenseQueries,
  useSuspenseQuery,
  type UseSuspenseQueryResult,
} from '@tanstack/react-query'
import { z } from 'zod'

import { get } from '@/data/api/client'
import { endpoints } from '@/data/api/endpoints'
import { companyRatiosSchema } from '@/lib/schemas/fundamentals'
import type { Market } from '@/lib/schemas/market-data'
import type { Company } from '@/lib/valuation/peers'

import { fetchQuotes } from './quotes'
import { stocksQuery } from './stocks'

/** Every company of a market with its value and ratios, at the prices of the same moment. */
const companiesQuery = (market: Market) =>
  queryOptions({
    queryKey: ['companies', market],
    queryFn: async ({ client, signal }): Promise<Company[]> => {
      const stocks = await client.fetchQuery(stocksQuery(market))
      const [quotes, ratios] = await Promise.all([
        fetchQuotes(
          stocks.map(({ symbol }) => symbol),
          signal,
        ),
        get(endpoints.ratios, [['market', market]], z.array(companyRatiosSchema), signal),
      ])
      return stocks.flatMap((stock, i) => {
        const found = ratios.find(({ symbol }) => symbol === stock.symbol)
        return found ? [{ ...found, stock, value: stock.sharesOutstanding * quotes[i]!.price }] : []
      })
    },
    staleTime: 5 * 60_000, // Some figures follow the price
  })

export const useCompanies = (market: Market) => useSuspenseQuery(companiesQuery(market)).data

const allOf = (results: UseSuspenseQueryResult<Company[]>[]) => results.flatMap(({ data }) => data)

/** The same for several markets together. */
export const useCompaniesOf = (markets: Market[]) =>
  useSuspenseQueries({ queries: markets.map(companiesQuery), combine: allOf })
