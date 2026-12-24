import type { Series } from '@/lib/indicators/smoothing'
import { ema, sma } from '@/lib/indicators/trend'
import { atr } from '@/lib/indicators/volatility'
import { vwap } from '@/lib/indicators/volume'
import { minutesPerCandle } from '@/lib/market/candles'
import { latestSession } from '@/lib/market/sessions'
import type { Horizon } from '@/lib/schemas/chart'
import type { Candle, Market, Timeframe } from '@/lib/schemas/market-data'

import type { TradeRules, Zone } from './trades'

interface Rule {
  timeframe: Timeframe
  /** Distances from the average, in ATRs: how far the price usually moves in a candle. */
  depth: number
  stop: number
  target: number
  maxCandles: number
  /** For buying and selling together, with taxes, fees and a slightly worse price. */
  cost: Record<Market, number>
}

/**
 * The same idea for every horizon: buy a small dip while the price is rising. The zone lies just
 * below an average, and the target is twice as far away as the stop. The settings are the same
 * for every stock. Fitting them to one stock would make its past look better than it was.
 */
export const signalRules = {
  day: {
    timeframe: '5m',
    depth: 0.5,
    stop: 2,
    target: 4,
    maxCandles: Infinity, // Sold at the end of the session
    cost: { IN: 0.0015, US: 0.001 },
  },
  month: {
    timeframe: '1D',
    depth: 0.5,
    stop: 2,
    target: 4,
    maxCandles: 15,
    cost: { IN: 0.003, US: 0.002 },
  },
  year: {
    timeframe: '1W',
    depth: 0.5,
    stop: 3,
    target: 6,
    maxCandles: 52,
    cost: { IN: 0.003, US: 0.002 },
  },
} as const satisfies Record<Horizon, Rule>

const MINUTE = 60_000
/** Prices jump around just after the open, and a trade needs time before the close. */
const AFTER_OPEN = 15 * MINUTE
const BEFORE_CLOSE = 30 * MINUTE

/** The average that the zone hangs from, and whether the price is rising at each candle. */
function trendOf(candles: Candle[], market: Market, horizon: Horizon) {
  if (horizon === 'day') {
    const average = vwap(candles, market)
    return { average, isRising: candles.map(({ close }, i) => above(close, average[i])) }
  }
  const [average, slower]: [Series, Series] =
    horizon === 'month'
      ? [ema(candles, 20), ema(candles, 50)]
      : [ema(candles, 50), sma(candles, 200)]
  return {
    average: average.map((value, i) => (slower[i] === null ? null : value)),
    isRising: candles.map(
      ({ close }, i) => above(close, average[i]) && above(average[i], slower[i]),
    ),
  }
}

const above = (a: number | null | undefined, b: number | null | undefined) =>
  a != null && b != null && a > b

interface Limits extends Pick<TradeRules, 'canBuy' | 'mustSell'> {
  /** Whether a trade may start in the candle after this one, which may not exist yet. */
  canBuyNext: (index: number) => boolean
}

/** When a day trade may start and has to end. Other horizons can trade in any candle. */
function dayLimits(candles: Candle[], market: Market): Limits {
  const length = minutesPerCandle[signalRules.day.timeframe] * MINUTE
  let session = { open: 0, close: 0 }
  const sessions = candles.map(({ time }) => {
    // Looking up a session is slow, so only do it when the last one is over
    if (time >= session.close) session = latestSession(time, market)
    return session
  })
  const isInHours = (time: number, { open, close }: typeof session) =>
    time >= open + AFTER_OPEN && time + length <= close - BEFORE_CLOSE
  return {
    // The zone comes from the candle before, which has to be from the same day
    canBuy: (i) => sessions[i - 1] === sessions[i] && isInHours(candles[i]!.time, sessions[i]!),
    canBuyNext: (i) => isInHours(candles[i]!.time + length, sessions[i]!),
    mustSell: (i) => {
      const isLast = candles[i]!.time + length >= sessions[i]!.close
      const next = sessions[i + 1]
      return isLast || (next !== undefined && next !== sessions[i])
    },
  }
}

const noLimits: Limits = { canBuy: () => true, canBuyNext: () => true, mustSell: () => false }

/** The zone after each candle, how to trade it, and where to sell when buying at any time. */
export function applyRule(candles: Candle[], market: Market, horizon: Horizon) {
  const { depth, stop, target, maxCandles, cost } = signalRules[horizon]
  const { average, isRising } = trendOf(candles, market, horizon)
  const ranges = atr(candles)
  const { canBuy, canBuyNext, mustSell } = horizon === 'day' ? dayLimits(candles, market) : noLimits

  const zones = average.map((top, i): Zone | null => {
    const range = ranges[i] ?? null
    if (top === null || range === null || !isRising[i] || !canBuyNext(i)) return null
    return {
      top,
      bottom: top - depth * range,
      stop: top - stop * range,
      target: top + target * range,
    }
  })
  // Over the same period as the signal, so the two can be compared
  const exits = average.map((value, i) => {
    const range = ranges[i] ?? null
    return value === null || range === null ? null : { below: stop * range, above: target * range }
  })
  const rules: TradeRules = { maxCandles, cost: cost[market], canBuy, mustSell }
  return { zones, exits, rules }
}
