import { useSuspenseQuery } from '@tanstack/react-query'
import { useDeferredValue, useEffect, useMemo } from 'react'

import { useDailyHistories } from '@/data/queries/candles'
import { useLiveQuotes } from '@/data/queries/quotes'
import { stocksQuery } from '@/data/queries/stocks'
import type { WatchedStock } from '@/data/storage/watchlist'
import { dayChange } from '@/lib/market/overview'
import { rangePosition, yearRange } from '@/lib/market/ranges'
import { priceWhenAdded, type Glance } from '@/lib/market/watching'
import type { Candle, Market, Quote, Stock } from '@/lib/schemas/market-data'
import { findOutlook, placeInZone } from '@/lib/signals/outlook'
import { useVisits } from '@/stores/visits'

/** Where the price is compared with the buy zone for Month, or `none` without one. */
export type ZonePlace = ReturnType<typeof placeInZone> | 'none'

export interface WatchedRow {
  stock: Stock
  saved: WatchedStock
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

function describe(stock: Stock, saved: WatchedStock, quote: Quote, candles: Candle[]): WatchedRow {
  const { price, time } = quote
  const range = yearRange(candles)
  const [low, high] = [range?.low ?? quote.low, range?.high ?? quote.high]
  const before = priceWhenAdded(saved, candles)
  const outlook = findOutlook(candles.slice(-ZONE_HISTORY), stock.market, 'month', time)
  return {
    stock,
    saved,
    quote,
    today: dayChange(quote),
    added: before === null ? null : { price: before, change: price / before - 1 },
    candles,
    year: { low, high, position: rangePosition(price, low, high) },
    zone: outlook.status === 'zone' ? placeInZone(price, outlook.zone) : 'none',
  }
}

/** Everything the watchlist shows of each stock of a market, in the order they were added. */
export function useWatched(market: Market, watched: WatchedStock[]) {
  const { data: stocks } = useSuspenseQuery(stocksQuery(market))
  // Deferred, so the rows stay visible while the prices of a new selection load
  const loaded = useDeferredValue(watched.map(({ symbol }) => symbol).join())
  const covered = useMemo(
    // A stock that Tickwise no longer covers has no quotes to ask for
    () =>
      loaded.split(',').flatMap((symbol) => stocks.find((stock) => stock.symbol === symbol) ?? []),
    [loaded, stocks],
  )
  const symbols = covered.map(({ symbol }) => symbol)
  const histories = useDailyHistories(symbols)
  const quotes = useLiveQuotes(symbols)

  return useMemo(
    () =>
      covered.flatMap((stock, i) => {
        const saved = watched.find(({ symbol }) => symbol === stock.symbol)
        return saved ? [describe(stock, saved, quotes[i]!, histories[i]!)] : []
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
    const stocks = Object.fromEntries(rows.map((row) => [row.stock.symbol, glanceAt(row)]))
    look(market, { at: Date.now(), stocks })
  }, [market, rows, look])
  return visits?.before ?? null
}
