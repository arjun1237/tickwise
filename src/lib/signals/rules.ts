import type { Series } from '@/lib/indicators/smoothing'
import { ema, sma } from '@/lib/indicators/trend'
import { atr } from '@/lib/indicators/volatility'
import { vwap } from '@/lib/indicators/volume'
import { minutesPerCandle } from '@/lib/market/candles'
import { latestSession, type Session } from '@/lib/market/sessions'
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

/** Lines that the rules compare: the closing price and averages of it. */
export type TrendLine = 'close' | 'vwap' | 'ema20' | 'ema50' | 'sma200'

/**
 * What has to be in order for the price to count as rising: each line above the next one. The
 * zone hangs from the second.
 */
function trendLines(
  candles: Candle[],
  market: Market,
  horizon: Horizon,
): { id: TrendLine; values: Series }[] {
  const close = { id: 'close' as const, values: candles.map((candle) => candle.close) }
  if (horizon === 'day') return [close, { id: 'vwap', values: vwap(candles, market) }]
  if (horizon === 'month') {
    return [
      close,
      { id: 'ema20', values: ema(candles, 20) },
      { id: 'ema50', values: ema(candles, 50) },
    ]
  }
  return [
    close,
    { id: 'ema50', values: ema(candles, 50) },
    { id: 'sma200', values: sma(candles, 200) },
  ]
}

/** One line that has to be above another. */
export interface Condition {
  line: TrendLine
  above: TrendLine
  value: number
  /** What the value has to be above */
  level: number
  isMet: boolean
}

/** Every condition at one candle, or none while an average still needs more history. */
function conditionsAt(lines: ReturnType<typeof trendLines>, index: number): Condition[] {
  const values = lines.map((line) => line.values[index] ?? null)
  if (values.includes(null)) return []
  return lines.slice(1).map(({ id }, i) => {
    const value = values[i]!
    const level = values[i + 1]!
    return { line: lines[i]!.id, above: id, value, level, isMet: value > level }
  })
}

interface Limits extends Pick<TradeRules, 'canBuy' | 'mustSell'> {
  /** Whether a trade may start in the candle after this one, which may not exist yet. */
  canBuyNext: (index: number) => boolean
}

/** The first and last moment of a session at which a day trade may start. */
export const buyingHours = ({ open, close }: Pick<Session, 'open' | 'close'>) => ({
  from: open + AFTER_OPEN,
  until: close - BEFORE_CLOSE,
})

/** When a day trade may start and has to end. Other horizons can trade in any candle. */
function dayLimits(candles: Candle[], market: Market): Limits {
  const length = minutesPerCandle[signalRules.day.timeframe] * MINUTE
  let session = { open: 0, close: 0 }
  const sessions = candles.map(({ time }) => {
    // Looking up a session is slow, so only do it when the last one is over
    if (time >= session.close) session = latestSession(time, market)
    return session
  })
  const isInHours = (time: number, day: typeof session) => {
    const { from, until } = buyingHours(day)
    return time >= from && time + length <= until
  }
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

/**
 * The zone after each candle and the conditions behind it, how to trade it, and where to sell
 * when buying at any time.
 */
export function applyRule(candles: Candle[], market: Market, horizon: Horizon) {
  const { depth, stop, target, maxCandles, cost } = signalRules[horizon]
  const lines = trendLines(candles, market, horizon)
  const conditions = candles.map((_, i) => conditionsAt(lines, i))
  const average = conditions.map((all) => all[0]?.level ?? null)
  const ranges = atr(candles)
  const { canBuy, canBuyNext, mustSell } = horizon === 'day' ? dayLimits(candles, market) : noLimits

  const zones = average.map((top, i): Zone | null => {
    const range = ranges[i] ?? null
    if (
      top === null ||
      range === null ||
      !conditions[i]!.every(({ isMet }) => isMet) ||
      !canBuyNext(i)
    )
      return null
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
  return { zones, exits, rules, conditions, canBuyNext }
}
