import { latestSession } from '@/lib/market/sessions'
import type { Candle, Market } from '@/lib/schemas/market-data'

import type { Series } from './smoothing'

/**
 * Volume-weighted average price since the market opened, starting again each session. Only
 * useful on intraday candles. Stays `null` without volume, as for an index.
 */
export function vwap(candles: Candle[], market: Market): Series {
  let sessionEnd = -Infinity
  let value = 0
  let volume = 0
  return candles.map((candle) => {
    // Looking up a session is slow, so only do it when the last one is over
    if (candle.time >= sessionEnd) {
      sessionEnd = latestSession(candle.time, market).close
      value = 0
      volume = 0
    }
    value += ((candle.high + candle.low + candle.close) / 3) * candle.volume
    volume += candle.volume
    return volume === 0 ? null : value / volume
  })
}
