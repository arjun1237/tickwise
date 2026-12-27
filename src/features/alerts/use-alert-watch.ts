import { useQueries, type UseQueryResult } from '@tanstack/react-query'
import { useEffect, useEffectEvent, useMemo } from 'react'

import { alertCandlesQuery } from '@/data/queries/alerts'
import { subscribeToQuotes } from '@/data/realtime/quote-stream'
import { markReached } from '@/data/storage/alerts'
import { firstHit, hitByQuote, type Alert, type Hit } from '@/lib/alerts/alerts'
import type { Candle } from '@/lib/schemas/market-data'

const dataOf = (results: UseQueryResult<Candle[]>[]) => results.map(({ data }) => data)

/**
 * Checks the alerts that still wait, against live quotes and against what happened while Tickwise
 * was closed. For one place that every page has. A stock whose prices don't load is checked again
 * later.
 */
export function useAlertWatch(alerts: Alert[], onReached: (alert: Alert, hit: Hit) => void) {
  const waiting = useMemo(() => alerts.filter(({ reached }) => !reached), [alerts])
  /** One request for each stock, back to its oldest alert */
  const starts = useMemo(() => {
    const oldest = new Map<string, number>()
    for (const { symbol, from } of waiting) {
      oldest.set(symbol, Math.min(from, oldest.get(symbol) ?? Infinity))
    }
    return [...oldest]
  }, [waiting])
  const histories = useQueries({
    queries: starts.map(([symbol, from]) => alertCandlesQuery(symbol, from)),
    combine: dataOf,
  })

  const report = useEffectEvent((alert: Alert, hit: Hit | null) => {
    if (!hit) return
    // Without storage, there are no alerts either
    void markReached(alert.id, hit).then(
      (isFirst) => isFirst && onReached(alert, hit),
      () => undefined,
    )
  })

  useEffect(() => {
    histories.forEach((candles, i) => {
      if (!candles) return
      waiting
        .filter(({ symbol }) => symbol === starts[i]?.[0])
        .forEach((alert) => report(alert, firstHit(alert, candles)))
    })
  }, [histories, starts, waiting])

  useEffect(() => {
    if (waiting.length === 0) return
    return subscribeToQuotes([...new Set(waiting.map(({ symbol }) => symbol))], (quotes) => {
      for (const alert of waiting) {
        const quote = quotes.find(({ symbol }) => symbol === alert.symbol)
        if (quote) report(alert, hitByQuote(alert, quote))
      }
    })
  }, [waiting])
}
