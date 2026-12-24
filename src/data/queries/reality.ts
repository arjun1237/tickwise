import { useMemo } from 'react'

import { finishedCandles } from '@/lib/market/candles'
import { parseSymbol } from '@/lib/market/symbols'
import type { Horizon } from '@/lib/schemas/chart'
import { pastFalls, riskRules } from '@/lib/signals/risk'
import { findRunUp, runUpRules } from '@/lib/signals/run-up'
import { signalRules } from '@/lib/signals/rules'

import { useLiveCandles } from './candles'
import { useLiveQuotes } from './quotes'

/** Whether the price has just moved unusually fast. Uses the same candles as the buy zone. */
export function useRunUp(symbol: string, horizon: Horizon) {
  const candles = useLiveCandles(symbol, signalRules[horizon].timeframe)
  return useMemo(() => findRunUp(candles, runUpRules[horizon]), [candles, horizon])
}

/** How far the price fell within the holding time of a horizon, with the live price. */
export function usePastFalls(symbol: string, horizon: Horizon) {
  const { timeframe, hold } = riskRules[horizon]
  const candles = useLiveCandles(symbol, timeframe)
  const { price, time } = useLiveQuotes([symbol])[0]!
  const { market } = parseSymbol(symbol)
  // Only changes when a candle finishes, unlike the price
  const count = finishedCandles(candles, timeframe, market, time).length
  const since = candles[0]?.time
  const falls = useMemo(
    () => pastFalls(candles.slice(0, count), hold),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- finished candles don't change, and live ticks replace the list
    [symbol, timeframe, hold, count, since],
  )
  return { falls, price }
}
