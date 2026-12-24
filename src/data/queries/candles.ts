import { queryOptions, useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { useEffect } from 'react'
import { z } from 'zod'

import { get } from '@/data/api/client'
import { endpoints } from '@/data/api/endpoints'
import { subscribeToQuotes } from '@/data/realtime/quote-stream'
import { isIntraday, withQuote } from '@/lib/market/candles'
import { parseSymbol } from '@/lib/market/symbols'
import { candleSchema, type Timeframe } from '@/lib/schemas/market-data'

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
