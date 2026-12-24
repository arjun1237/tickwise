import { finishedCandles } from '@/lib/market/candles'
import { latestSession, nextSession } from '@/lib/market/sessions'
import type { Horizon } from '@/lib/schemas/chart'
import type { Candle, Market } from '@/lib/schemas/market-data'

import { applyRule, buyingHours, signalRules, type Condition } from './rules'
import type { Zone } from './trades'

/** Whether there is a buy zone right now, and if not, why. */
export type Outlook = { conditions: Condition[] } & (
  | { status: 'zone'; zone: Zone }
  /** The price isn't rising, so at least one condition isn't met */
  | { status: 'no-trend' }
  /** Day only: too close to the open or the close, or the market is closed */
  | { status: 'out-of-hours'; resumesAt: number }
  | { status: 'too-little-history' }
)

/** When day trades may start again. */
function nextBuyingTime(now: number, market: Market) {
  const { from } = buyingHours(latestSession(now, market))
  return now < from ? from : buyingHours(nextSession(now, market)).from
}

/**
 * The buy zone that the finished candles lead to. Takes candles of the rule's timeframe, oldest
 * first, and leaves out the one still forming.
 */
export function findOutlook(
  candles: Candle[],
  market: Market,
  horizon: Horizon,
  now: number,
): Outlook {
  const finished = finishedCandles(candles, signalRules[horizon].timeframe, market, now)
  const { zones, exits, conditions: all, canBuyNext } = applyRule(finished, market, horizon)
  const last = finished.length - 1
  const zone = zones[last]
  const conditions = all[last] ?? []
  if (zone) return { status: 'zone', zone, conditions }
  // Checked before the trend: when nothing can be bought, the trend doesn't matter yet
  if (last >= 0 && !canBuyNext(last)) {
    return { status: 'out-of-hours', resumesAt: nextBuyingTime(now, market), conditions }
  }
  if (!exits[last]) return { status: 'too-little-history', conditions: [] }
  return { status: 'no-trend', conditions }
}

/** Where a price stands compared with a zone. */
export function placeInZone(price: number, { top, bottom, stop }: Zone) {
  if (price > top) return 'above'
  if (price >= bottom) return 'inside'
  return price > stop ? 'below' : 'stopped'
}
