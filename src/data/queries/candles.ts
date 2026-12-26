import {
  queryOptions,
  useQuery,
  useQueryClient,
  useSuspenseQueries,
  useSuspenseQuery,
  type UseSuspenseQueryResult,
} from '@tanstack/react-query'
import { useEffect, useMemo } from 'react'
import { z } from 'zod'

import { get } from '@/data/api/client'
import { endpoints } from '@/data/api/endpoints'
import { subscribeToQuotes } from '@/data/realtime/quote-stream'
import { isIntraday, withQuote } from '@/lib/market/candles'
import { parseSymbol } from '@/lib/market/symbols'
import { candleSchema, type Candle, type Timeframe } from '@/lib/schemas/market-data'

import { useLiveQuotes } from './quotes'

/** Far more than a chart shows at first, as long averages need history from before that. */
const CANDLES = 1000
const MINUTE = 60_000

export const fetchCandles = (
  symbol: string,
  timeframe: Timeframe,
  limit: number,
  signal?: AbortSignal,
) =>
  get(
    endpoints.candles,
    [
      ['symbol', symbol],
      ['timeframe', timeframe],
      ['limit', String(limit)],
    ],
    z.array(candleSchema),
    signal,
  )

export const candlesQuery = (symbol: string, timeframe: Timeframe, limit = CANDLES) =>
  queryOptions({
    queryKey: ['candles', symbol, timeframe, limit],
    queryFn: ({ signal }) => fetchCandles(symbol, timeframe, limit, signal),
  })

/** Adds live quotes to candles that are already loaded. */
export function useCandleUpdates(symbol: string, timeframe: Timeframe) {
  const queryClient = useQueryClient()
  useEffect(() => {
    const { queryKey } = candlesQuery(symbol, timeframe)
    const { market } = parseSymbol(symbol)
    return subscribeToQuotes([symbol], ([quote]) => {
      if (!quote) return
      queryClient.setQueryData(
        queryKey,
        (candles) => candles && withQuote(candles, quote, timeframe, market),
        // Not a fresh load, so gaps still get filled when the user comes back to the tab
        { updatedAt: queryClient.getQueryState(queryKey)?.dataUpdatedAt },
      )
    })
  }, [symbol, timeframe, queryClient])
}

/** Candles, oldest first, kept up to date by the live stream. */
export function useLiveCandles(symbol: string, timeframe: Timeframe) {
  const { data } = useSuspenseQuery({
    ...candlesQuery(symbol, timeframe),
    // Corrects what the stream missed, such as moves between two quotes
    refetchInterval: isIntraday(timeframe) ? MINUTE : 5 * MINUTE,
  })
  useCandleUpdates(symbol, timeframe)
  return data
}

/** Daily candles, or none while they load or can't be loaded. Never holds up a section. */
export function useDailyCandlesIfAny(symbol: string) {
  const { data } = useQuery(candlesQuery(symbol, '1D'))
  useCandleUpdates(symbol, '1D')
  return data
}

const dataOf = (results: UseSuspenseQueryResult<Candle[]>[]) => results.map(({ data }) => data)

/** Daily candles of several stocks, each oldest first and up to its live price. */
export function useDailyHistories(symbols: string[], limit = CANDLES) {
  const histories = useSuspenseQueries({
    queries: symbols.map((symbol) => ({
      ...candlesQuery(symbol, '1D', limit),
      refetchInterval: 5 * MINUTE,
    })),
    combine: dataOf,
  })
  const quotes = useLiveQuotes(symbols)
  return useMemo(
    () =>
      histories.map((candles, i) => {
        const quote = quotes[i]!
        return withQuote(candles, quote, '1D', parseSymbol(quote.symbol).market)
      }),
    [histories, quotes],
  )
}
