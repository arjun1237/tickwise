import { latestSession } from '@/lib/market/sessions'
import type { Market } from '@/lib/schemas/market-data'

import { getSimulation } from './settings'

/** The time the simulator should use for a market. */
export function simulatedNow(market: Market, now = Date.now(), clock = getSimulation().clock) {
  const { open, close } = latestSession(now, market)
  if (clock === 'market' || now < close) return now
  // Closed: play the last session again, over and over
  return open + ((now - close) % (close - open))
}
