import type { Candle } from '@/lib/schemas/market-data'

/** A range of prices to buy in, and where to sell again. */
export interface Zone {
  top: number
  bottom: number
  stop: number
  target: number
}

export interface Trade {
  /** Start of the candle it was bought in. */
  boughtAt: number
  /** Start of the candle it was sold in. */
  soldAt: number
  buyPrice: number
  sellPrice: number
  /** Gain or loss after costs, as a ratio: 0.05 is 5%. */
  result: number
  reason: 'stop' | 'target' | 'time'
}

export type OpenTrade = Pick<Trade, 'boughtAt' | 'buyPrice'> & Pick<Zone, 'stop' | 'target'>

export interface TradeRules {
  /** Costs of buying and selling together, as a ratio of the price. */
  cost: number
  /** Sell at the close of this many candles, counting the one it was bought in. */
  maxCandles: number
  /** Whether a trade may start in the candle at this position. */
  canBuy: (index: number) => boolean
  /** Whether everything is sold at the close of the candle at this position. */
  mustSell: (index: number) => boolean
}

type Exit = Pick<Trade, 'sellPrice' | 'reason'> & { index: number }

/**
 * How a trade ends, or null while it is still open. Candles don't tell in which order their
 * prices came, so when in doubt it takes the worse outcome.
 */
function findExit(
  candles: Candle[],
  bought: number,
  { stop, target }: Pick<Zone, 'stop' | 'target'>,
  { maxCandles, mustSell }: TradeRules,
): Exit | null {
  for (let index = bought; index < candles.length; index++) {
    const { open, high, low, close } = candles[index]!
    const isLater = index > bought
    // A price that jumps past the stop or target overnight sells at the open
    if (isLater && open <= stop) return { index, sellPrice: open, reason: 'stop' }
    if (isLater && open >= target) return { index, sellPrice: open, reason: 'target' }
    if (low <= stop) return { index, sellPrice: stop, reason: 'stop' }
    // The high of the first candle may have come before the purchase
    if (isLater && high >= target) return { index, sellPrice: target, reason: 'target' }
    if (index - bought + 1 >= maxCandles || mustSell(index)) {
      return { index, sellPrice: close, reason: 'time' }
    }
  }
  return null
}

/** Gain or loss after costs, as a ratio. */
export const resultOf = (buyPrice: number, sellPrice: number, cost: number) =>
  sellPrice / buyPrice - 1 - cost

/**
 * Buys whenever the price enters a zone, one trade at a time. `zones[i]` is known at the close
 * of candle `i`, so it can only be bought in the candle after it.
 */
export function simulateTrades(candles: Candle[], zones: (Zone | null)[], rules: TradeRules) {
  const trades: Trade[] = []
  for (let index = 1; index < candles.length; index++) {
    const zone = zones[index - 1]
    const { time, open, low } = candles[index]!
    if (!zone || !rules.canBuy(index)) continue
    // Never came down to the zone, or had already fallen through it
    if (low > zone.top || open < zone.bottom) continue

    const buyPrice = Math.min(open, zone.top)
    const exit = findExit(candles, index, zone, rules)
    if (!exit) {
      const openTrade: OpenTrade = {
        boughtAt: time,
        buyPrice,
        stop: zone.stop,
        target: zone.target,
      }
      return { trades, openTrade }
    }
    trades.push({
      boughtAt: time,
      soldAt: candles[exit.index]!.time,
      buyPrice,
      sellPrice: exit.sellPrice,
      result: resultOf(buyPrice, exit.sellPrice, rules.cost),
      reason: exit.reason,
    })
    index = exit.index
  }
  return { trades, openTrade: null }
}

/**
 * Results of buying at the open of every candle where that is allowed, without waiting for a
 * zone. `exits[i]` holds how far below and above the price to sell, known at the close of
 * candle `i`. A signal is only worth something if it does better than this.
 */
export function buyAnyTime(
  candles: Candle[],
  exits: ({ below: number; above: number } | null)[],
  rules: TradeRules,
) {
  const results: number[] = []
  for (let index = 1; index < candles.length; index++) {
    const distance = exits[index - 1]
    if (!distance || !rules.canBuy(index)) continue
    const { open } = candles[index]!
    const levels = { stop: open - distance.below, target: open + distance.above }
    const exit = findExit(candles, index, levels, rules)
    if (exit) results.push(resultOf(open, exit.sellPrice, rules.cost))
  }
  return results
}
