import {
  queryOptions,
  useQueries,
  useSuspenseQueries,
  useSuspenseQuery,
  type UseSuspenseQueryResult,
} from '@tanstack/react-query'
import { z } from 'zod'

import { get } from '@/data/api/client'
import { endpoints } from '@/data/api/endpoints'
import { comparedTypes, type Comparable } from '@/lib/market/comparison'
import { coveredTypes, type CoveredInstrument } from '@/lib/market/instruments'
import { parseSymbol } from '@/lib/market/symbols'
import {
  etfSchema,
  indexSchema,
  marketSchema,
  stockSchema,
  trustSchema,
  type InstrumentType,
  type Market,
} from '@/lib/schemas/market-data'

const schemas = {
  stock: stockSchema,
  index: indexSchema,
  etf: etfSchema,
  trust: trustSchema,
} satisfies Record<InstrumentType, z.ZodType>

/** Every instrument of one type in a market. */
export const instrumentsQuery = <Type extends InstrumentType>(market: Market, type: Type) =>
  queryOptions({
    queryKey: ['instruments', market, type],
    queryFn: ({ signal }) =>
      get(
        endpoints.instruments,
        [
          ['market', market],
          ['type', type],
        ],
        z.array(schemas[type]),
        signal,
      ),
    staleTime: Infinity, // The list doesn't change during a visit
  })

/** The ETFs of a market. */
export const useEtfs = (market: Market) => useSuspenseQuery(instrumentsQuery(market, 'etf')).data

/** The REITs and InvITs of a market. */
export const useTrusts = (market: Market) =>
  useSuspenseQuery(instrumentsQuery(market, 'trust')).data

/** The indices of a market, the most important ones first. */
export const useIndices = (market: Market) =>
  useSuspenseQuery(instrumentsQuery(market, 'index')).data

const coveredQueries = (market: Market) =>
  coveredTypes.map((type) => instrumentsQuery(market, type))

const allOf = (results: UseSuspenseQueryResult<CoveredInstrument[]>[]) =>
  results.flatMap(({ data }) => data)

/** Everything in a market that has a page. Only to look something up, as types never mix in lists. */
export const useCovered = (market: Market): CoveredInstrument[] =>
  useSuspenseQueries({ queries: coveredQueries(market), combine: allOf })

const comparableQueries = marketSchema.options.flatMap((market) =>
  comparedTypes.map((type) => instrumentsQuery(market, type)),
)

const allComparable = (results: UseSuspenseQueryResult<Comparable[]>[]) =>
  results.flatMap(({ data }) => data)

/** Every stock, ETF and trust of both markets, to find out what an address compares. */
export const useComparable = (): Comparable[] =>
  useSuspenseQueries({ queries: comparableQueries, combine: allComparable })

/** A stock, an ETF or an index by its symbol, or undefined if Tickwise doesn't cover it. */
export const useInstrument = (symbol: string) =>
  useCovered(parseSymbol(symbol).market).find((item) => item.symbol === symbol)

/** The names of instruments, or their symbols while the names load. Never holds up a section. */
export function useNames(symbols: string[]) {
  const markets = [...new Set(symbols.map((symbol) => parseSymbol(symbol).market))]
  const lists = useQueries({ queries: markets.flatMap(coveredQueries) })
  const covered = lists.flatMap(({ data }): CoveredInstrument[] => data ?? [])
  return (symbol: string) => covered.find((item) => item.symbol === symbol)?.name ?? symbol
}
