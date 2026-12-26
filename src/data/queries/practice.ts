import { useSuspenseQuery } from '@tanstack/react-query'

import type { Candle } from '@/lib/schemas/market-data'

import { candlesQuery } from './candles'

/** All daily candles there are. */
const HISTORY = 5000

// The last one can still change
const withoutLatest = (candles: Candle[]) => candles.slice(0, -1)

/** Finished daily candles, oldest first. Never reloads, as that could move a round. */
export const usePastCandles = (symbol: string) =>
  useSuspenseQuery({
    ...candlesQuery(symbol, '1D', HISTORY),
    staleTime: Infinity,
    select: withoutLatest,
  }).data
