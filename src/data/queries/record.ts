import { queryOptions, useQuery } from '@tanstack/react-query'

import { finishedCandles } from '@/lib/market/candles'
import { parseSymbol } from '@/lib/market/symbols'
import type { Horizon } from '@/lib/schemas/chart'
import type { Market } from '@/lib/schemas/market-data'
import { findSignal } from '@/lib/signals/backtest'
import { combineReceipts, type Receipt } from '@/lib/signals/receipt'
import { signalRules } from '@/lib/signals/rules'

import { fetchCandles } from './candles'
import { fetchQuotes, quotesQuery } from './quotes'
import { stocksQuery } from './stocks'

/** About 3 months for Day, and everything there is for Month and Year. */
const HISTORY = 5000
/** Stocks of a market that load at the same time. */
const BATCH = 3
const MINUTE = 60_000

/** A record only changes when a candle finishes. */
const refreshAfter = (horizon: Horizon) => (horizon === 'day' ? 5 : 60) * MINUTE

/** `now` has to be from before the candles were loaded, or a half-finished one could count. */
async function testSignal(symbol: string, horizon: Horizon, now: number, signal: AbortSignal) {
  const { market } = parseSymbol(symbol)
  const { timeframe } = signalRules[horizon]
  const candles = await fetchCandles(symbol, timeframe, HISTORY, signal)
  return findSignal(finishedCandles(candles, timeframe, market, now), market, horizon)
}

/** How a horizon's buy zones did on a stock in the past. Keeps the trades, not the candles. */
export const recordQuery = (symbol: string, horizon: Horizon) =>
  queryOptions({
    queryKey: ['record', symbol, horizon],
    queryFn: async ({ signal }) => {
      const [quote] = await fetchQuotes([symbol], signal)
      return testSignal(symbol, horizon, quote!.time, signal)
    },
    staleTime: refreshAfter(horizon),
    refetchInterval: refreshAfter(horizon),
  })

/** The same for all stocks of a market together. Needs the history of each, so it is slow. */
export const marketRecordQuery = (market: Market, horizon: Horizon) =>
  queryOptions({
    queryKey: ['market-record', market, horizon],
    queryFn: async ({ client, signal }) => {
      const stocks = await client.fetchQuery(stocksQuery(market))
      const quotes = await fetchQuotes(
        stocks.map(({ symbol }) => symbol),
        signal,
      )
      const receipts: (Receipt | null)[] = []
      for (let i = 0; i < quotes.length; i += BATCH) {
        const records = await Promise.all(
          quotes
            .slice(i, i + BATCH)
            .map(({ symbol, time }) => testSignal(symbol, horizon, time, signal)),
        )
        receipts.push(...records.map(({ receipt }) => receipt))
      }
      return { tested: stocks.length, receipt: combineReceipts(receipts) }
    },
    staleTime: 60 * MINUTE,
    gcTime: 60 * MINUTE,
  })

/** The latest price, or null while there is none. Never holds up a section. */
export function useLatestPrice(symbol: string) {
  const { data } = useQuery(quotesQuery([symbol]))
  return data?.[0]?.price ?? null
}
