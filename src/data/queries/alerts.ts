import { queryOptions } from '@tanstack/react-query'

import { candlesSince } from '@/lib/alerts/alerts'
import { parseSymbol } from '@/lib/market/symbols'

import { fetchCandles } from './candles'

/** Live quotes do the rest while Tickwise is open. This also catches what they missed. */
const REFRESH = 5 * 60_000

/** Candles from the session before `from` until now, to see what an alert missed. */
export const alertCandlesQuery = (symbol: string, from: number) =>
  queryOptions({
    queryKey: ['alert-candles', symbol, from],
    queryFn: ({ signal }) => {
      const { timeframe, limit } = candlesSince(from, Date.now(), parseSymbol(symbol).market)
      return fetchCandles(symbol, timeframe, limit, signal)
    },
    staleTime: REFRESH,
    refetchInterval: REFRESH,
  })
