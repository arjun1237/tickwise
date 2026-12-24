import type { Horizon } from '@/lib/schemas/chart'
import type { Candle, Market } from '@/lib/schemas/market-data'

import { makeReceipt, type Receipt } from './receipt'
import { applyRule } from './rules'
import { buyAnyTime, simulateTrades, type OpenTrade, type Trade, type Zone } from './trades'

export interface Signal {
  /** Where to buy next, or null if the price isn't rising or, for Day, it is too early or late. */
  zone: Zone | null
  /** A past signal that hasn't reached its stop, target or last day yet. */
  openTrade: OpenTrade | null
  /** Finished trades, oldest first. */
  trades: Trade[]
  receipt: Receipt | null
  /** Start of the first candle that could be tested, or null with too little history. */
  testedFrom: number | null
}

/**
 * The buy zone for a horizon and how such zones did in the past. Needs finished candles of the
 * rule's timeframe, oldest first: see `finishedCandles`.
 */
export function findSignal(candles: Candle[], market: Market, horizon: Horizon): Signal {
  const { zones, exits, rules } = applyRule(candles, market, horizon)
  const { trades, openTrade } = simulateTrades(candles, zones, rules)
  const firstTested = exits.findIndex((exit) => exit !== null)
  return {
    zone: zones.at(-1) ?? null,
    openTrade,
    trades,
    receipt: makeReceipt(trades, buyAnyTime(candles, exits, rules)),
    testedFrom: candles[firstTested]?.time ?? null,
  }
}
