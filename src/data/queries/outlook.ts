import { useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'

import { parseSymbol } from '@/lib/market/symbols'
import type { Horizon } from '@/lib/schemas/chart'
import type { Candle, Quote } from '@/lib/schemas/market-data'
import { findOutlook } from '@/lib/signals/outlook'
import { signalRules } from '@/lib/signals/rules'

import { candlesQuery, useCandleUpdates, useLiveCandles } from './candles'
import { quotesQuery, useLiveQuotes } from './quotes'

// The time of the quote is the market's own clock, which can differ from this computer's
const outlookFor = (candles: Candle[], quote: Quote, horizon: Horizon) =>
  findOutlook(candles, parseSymbol(quote.symbol).market, horizon, quote.time)

/** Whether a stock has a buy zone now, with its live price. */
export function useOutlook(symbol: string, horizon: Horizon) {
  const candles = useLiveCandles(symbol, signalRules[horizon].timeframe)
  const quote = useLiveQuotes([symbol])[0]!
  const outlook = useMemo(() => outlookFor(candles, quote, horizon), [candles, quote, horizon])
  return { outlook, price: quote.price }
}

/** Only the buy zone, or null while it loads or can't be loaded. Never holds up a section. */
export function useBuyZone(symbol: string, horizon: Horizon) {
  const { timeframe } = signalRules[horizon]
  const { data: candles } = useQuery(candlesQuery(symbol, timeframe))
  const { data: quotes } = useQuery(quotesQuery([symbol]))
  useCandleUpdates(symbol, timeframe)
  const quote = quotes?.[0]
  return useMemo(() => {
    if (!candles || !quote) return null
    const outlook = outlookFor(candles, quote, horizon)
    return outlook.status === 'zone' ? outlook.zone : null
  }, [candles, quote, horizon])
}
