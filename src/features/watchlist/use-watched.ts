import { useDeferredValue, useEffect, useMemo } from 'react'

import { useDailyHistories } from '@/data/queries/candles'
import { useCovered } from '@/data/queries/instruments'
import { useLiveQuotes } from '@/data/queries/quotes'
import type { Watched } from '@/data/storage/watchlist'
import type { CoveredInstrument } from '@/lib/market/instruments'
import { dayChange } from '@/lib/market/overview'
import { rangePosition, yearRange } from '@/lib/market/ranges'
import { priceWhenAdded, type Glance } from '@/lib/market/watching'
import type { Candle, Market, Quote } from '@/lib/schemas/market-data'
import { findOutlook, placeInZone } from '@/lib/signals/outlook'
import { useVisits } from '@/stores/visits'

/** Where the price is compared with the buy zone for Month, or `none` without one, as for an index. */
export type ZonePlace = ReturnType<typeof placeInZone> | 'none'

export interface WatchedRow {
  instrument: CoveredInstrument
  saved: Watched
  quote: Quote
  today: number
  /** Null if the price at that time isn't known */
  added: { price: number; change: number } | null
  /** Daily, oldest first, up to the live price */
  candles: Candle[]
  year: { low: number; high: number; position: number }
  zone: ZonePlace
}

/** The averages behind the zone need no more than this. */
const ZONE_HISTORY = 400

function placeOf({ market, type }: CoveredInstrument, { price, time }: Quote, candles: Candle[]) {
  // Nobody can buy an index directly
  if (type === 'index') return 'none'
  const outlook = findOutlook(candles.slice(-ZONE_HISTORY), market, 'month', time)
  return outlook.status === 'zone' ? placeInZone(price, outlook.zone) : 'none'
}

function describe(
  instrument: CoveredInstrument,
  saved: Watched,
  quote: Quote,
  candles: Candle[],
): WatchedRow {
  const { price } = quote
  const range = yearRange(candles)
  const [low, high] = [range?.low ?? quote.low, range?.high ?? quote.high]
  const before = priceWhenAdded(saved, candles)
  return {
    instrument,
    saved,
    quote,
    today: dayChange(quote),
    added: before === null ? null : { price: before, change: price / before - 1 },
    candles,
    year: { low, high, position: rangePosition(price, low, high) },
    zone: placeOf(instrument, quote, candles),
  }
}

/** Everything the watchlist shows of a market, in the order they were added. */
export function useWatched(market: Market, watched: Watched[]) {
  const all = useCovered(market)
  // Deferred, so the rows stay visible while the prices of a new selection load
  const loaded = useDeferredValue(watched.map(({ symbol }) => symbol).join())
  const covered = useMemo(
    // What Tickwise no longer covers has no quotes to ask for
    () => loaded.split(',').flatMap((symbol) => all.find((item) => item.symbol === symbol) ?? []),
    [all, loaded],
  )
  const symbols = covered.map(({ symbol }) => symbol)
  const histories = useDailyHistories(symbols)
  const quotes = useLiveQuotes(symbols)

  return useMemo(
    () =>
      covered.flatMap((instrument, i) => {
        const saved = watched.find(({ symbol }) => symbol === instrument.symbol)
        return saved ? [describe(instrument, saved, quotes[i]!, histories[i]!)] : []
      }),
    [covered, watched, quotes, histories],
  )
}

export const glanceAt = ({ quote, year, zone, candles }: WatchedRow): Glance => ({
  price: quote.price,
  low: year.low,
  high: year.high,
  inZone: zone === 'inside',
  day: candles.at(-1)?.time ?? 0,
})

/** Remembers what the user sees now, and returns the visit before this one. */
export function useLastVisit(market: Market, rows: WatchedRow[]) {
  const look = useVisits((state) => state.look)
  const visits = useVisits((state) => state.visits[market])
  useEffect(() => {
    if (rows.length === 0) return
    const stocks = Object.fromEntries(rows.map((row) => [row.instrument.symbol, glanceAt(row)]))
    look(market, { at: Date.now(), stocks })
  }, [market, rows, look])
  return visits?.before ?? null
}
