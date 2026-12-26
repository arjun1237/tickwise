import { queryOptions } from '@tanstack/react-query'

import { finishedCandles } from '@/lib/market/candles'
import { parseSymbol } from '@/lib/market/symbols'
import type { Facts } from '@/lib/thesis/conditions'

import { fetchCandles } from './candles'
import { fundamentalsQuery } from './fundamentals'
import { fetchQuotes } from './quotes'

/** About four years of trading days */
const HISTORY = 1000
/** A close or new results come once a day at most. */
const REFRESH = 15 * 60_000

/** What the conditions of a thesis are checked against. */
export const thesisFactsQuery = (symbol: string) =>
  queryOptions({
    queryKey: ['thesis-facts', symbol],
    queryFn: async ({ client, signal }): Promise<Facts> => {
      const { market } = parseSymbol(symbol)
      // Before the candles, or a half-finished day could count as a close
      const [quote] = await fetchQuotes([symbol], signal)
      const [candles, { years }] = await Promise.all([
        fetchCandles(symbol, '1D', HISTORY, signal),
        client.fetchQuery(fundamentalsQuery(symbol)),
      ])
      return { market, candles: finishedCandles(candles, '1D', market, quote!.time), years }
    },
    staleTime: REFRESH,
    refetchInterval: REFRESH,
  })
