import { queryOptions } from '@tanstack/react-query'

import { finishedCandles } from '@/lib/market/candles'
import { parseSymbol } from '@/lib/market/symbols'
import type { Facts } from '@/lib/thesis/conditions'
import type { Thesis } from '@/lib/thesis/thesis'

import { fetchCandles } from './candles'
import { fundamentalsQuery } from './fundamentals'
import { fetchQuotes } from './quotes'
import { trustProfileQuery } from './trust'

/** About four years of trading days */
const HISTORY = 1000
/** A close or new results come once a day at most. */
const REFRESH = 15 * 60_000

/** What the conditions of a thesis are checked against. Without a type, it is a stock. */
export const thesisFactsQuery = ({ symbol, type = 'stock' }: Pick<Thesis, 'symbol' | 'type'>) =>
  queryOptions({
    queryKey: ['thesis-facts', symbol],
    queryFn: async ({ client, signal }): Promise<Facts> => {
      const { market } = parseSymbol(symbol)
      // Before the candles, or a half-finished day could count as a close
      const [quote] = await fetchQuotes([symbol], signal)
      const [candles, years, trust] = await Promise.all([
        fetchCandles(symbol, '1D', HISTORY, signal),
        // A fund has no accounts like those of a company, and those of a trust would mislead
        type === 'stock'
          ? client.fetchQuery(fundamentalsQuery(symbol)).then((all) => all.years)
          : [],
        type === 'trust' ? client.fetchQuery(trustProfileQuery(symbol)) : null,
      ])
      return { market, candles: finishedCandles(candles, '1D', market, quote!.time), years, trust }
    },
    staleTime: REFRESH,
    refetchInterval: REFRESH,
  })
