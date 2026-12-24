import { describe, expect, it } from 'vitest'

import { finishedCandles } from '@/lib/market/candles'
import { sessionOn } from '@/lib/market/sessions'
import { horizonSchema, type Horizon } from '@/lib/schemas/chart'
import { findInstrument, stocks } from '@/mocks/fixtures'
import { candlesUntil } from '@/mocks/simulator/prices'

import { findSignal } from './backtest'
import { findOutlook, placeInZone } from './outlook'
import { signalRules } from './rules'

const MINUTE = 60_000
const session = sessionOn('2026-12-23', 'IN')
const next = sessionOn('2026-12-24', 'IN')
const noon = session.open + 160 * MINUTE

// Enough for the longest average, SMA 200. Simulating more history is slow.
const load = (symbol: string, horizon: Horizon, now: number, limit = 260) =>
  candlesUntil(findInstrument(symbol)!, signalRules[horizon].timeframe, limit, now)
const outlookAt = (symbol: string, horizon: Horizon, now: number, limit?: number) =>
  findOutlook(load(symbol, horizon, now, limit), 'IN', horizon, now)

describe.each(horizonSchema.options)('%s', (horizon) => {
  const symbols = stocks.filter(({ market }) => market === 'IN').map(({ symbol }) => symbol)
  const outlooks = symbols.map((symbol) => {
    const candles = load(symbol, horizon, noon)
    return { candles, outlook: findOutlook(candles, 'IN', horizon, noon) }
  })

  it('has stocks with a zone and stocks without one', () => {
    const statuses = new Set(outlooks.map(({ outlook }) => outlook.status))
    expect([...statuses].sort()).toEqual(['no-trend', 'zone'])
  })

  it('shows a zone exactly when every condition is met', () => {
    for (const { outlook } of outlooks) {
      expect(outlook.conditions.length).toBeGreaterThan(0)
      expect(outlook.conditions.every(({ isMet }) => isMet)).toBe(outlook.status === 'zone')
    }
  })

  it('agrees with the backtest', () => {
    const { timeframe } = signalRules[horizon]
    for (const { candles, outlook } of outlooks) {
      const finished = finishedCandles(candles, timeframe, 'IN', noon)
      const { zone } = findSignal(finished, 'IN', horizon)
      expect(outlook.status === 'zone' ? outlook.zone : null).toEqual(zone)
    }
  })

  it('needs enough history', () => {
    expect(outlookAt('NSE:TCS', horizon, noon, 5).status).toBe('too-little-history')
    expect(findOutlook([], 'IN', horizon, noon).status).toBe('too-little-history')
  })
})

it.each([
  ['just after the open', session.open + 5 * MINUTE, session.open + 15 * MINUTE],
  ['shortly before the close', session.close - 30 * MINUTE, next.open + 15 * MINUTE],
  ['after the close', session.close + 60 * MINUTE, next.open + 15 * MINUTE],
])('says when day trades resume %s', (_, now, resumesAt) => {
  expect(outlookAt('NSE:TCS', 'day', now)).toMatchObject({ status: 'out-of-hours', resumesAt })
})

it('allows day trades from 15 minutes after the open', () => {
  expect(outlookAt('NSE:TCS', 'day', session.open + 15 * MINUTE).status).not.toBe('out-of-hours')
})

it('says where a price stands compared with a zone', () => {
  const zone = { top: 100, bottom: 98, stop: 90, target: 120 }
  expect([101, 100, 98, 97, 90].map((price) => placeInZone(price, zone))).toEqual([
    'above',
    'inside',
    'inside',
    'below',
    'stopped',
  ])
})
