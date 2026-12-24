import { describe, expect, it } from 'vitest'

import { latestSession, sessionOn } from '@/lib/market/sessions'
import { horizonSchema } from '@/lib/schemas/chart'
import { findInstrument } from '@/mocks/fixtures'
import { candlesUntil } from '@/mocks/simulator/prices'

import { findSignal } from './backtest'
import { applyRule, signalRules } from './rules'

const MINUTE = 60_000
const { close: now } = sessionOn('2026-12-23', 'US')
const symbols = ['NSE:RELIANCE', 'NASDAQ:AAPL']
const cases = horizonSchema.options.flatMap((horizon) =>
  symbols.map((symbol) => {
    const stock = findInstrument(symbol)!
    const candles = candlesUntil(stock, signalRules[horizon].timeframe, 1500, now)
    return { horizon, symbol, market: stock.market, candles }
  }),
)

describe.each(cases)('$horizon signal for $symbol', ({ horizon, market, candles }) => {
  const { zones } = applyRule(candles, market, horizon)
  const { trades, receipt, testedFrom } = findSignal(candles, market, horizon)

  it('has trades to check', () => {
    expect(trades.length).toBeGreaterThan(0)
    expect(receipt!.count).toBe(trades.length)
    expect(testedFrom).toBeLessThan(trades[0]!.boughtAt)
  })

  // A result that uses later prices would look good in the past and never work again
  it('never looks ahead', () => {
    for (const share of [0.5, 0.7, 0.9, 0.99]) {
      const length = Math.floor(candles.length * share)
      const known = candles.slice(0, length)
      expect(applyRule(known, market, horizon).zones).toEqual(zones.slice(0, length))
      const end = known.at(-1)!.time
      expect(
        findSignal(known, market, horizon).trades.filter(({ soldAt }) => soldAt < end),
      ).toEqual(trades.filter(({ soldAt }) => soldAt < end))
    }
  })

  it('puts the target twice as far away as the stop', () => {
    for (const zone of zones) {
      if (!zone) continue
      expect((zone.target - zone.top) / (zone.top - zone.stop)).toBeCloseTo(2)
      expect(zone.bottom).toBeLessThan(zone.top)
      expect(zone.stop).toBeLessThan(zone.bottom)
    }
  })

  it('holds no trade longer than allowed', () => {
    const position = new Map(candles.map(({ time }, i) => [time, i]))
    for (const { boughtAt, soldAt } of trades) {
      const held = position.get(soldAt)! - position.get(boughtAt)! + 1
      expect(held).toBeLessThanOrEqual(signalRules[horizon].maxCandles)
    }
  })
})

it.each(cases.filter(({ horizon }) => horizon === 'day'))(
  'day trades for $symbol stay within one session and away from its edges',
  ({ market, candles }) => {
    for (const { boughtAt, soldAt } of findSignal(candles, market, 'day').trades) {
      const { open, close } = latestSession(boughtAt, market)
      expect(boughtAt).toBeGreaterThanOrEqual(open + 15 * MINUTE)
      expect(boughtAt).toBeLessThan(close - 30 * MINUTE)
      expect(soldAt).toBeLessThan(close)
    }
  },
)

it('has no day zone once the session is over', () => {
  const candles = candlesUntil(findInstrument('NASDAQ:AAPL')!, '5m', 1500, now)
  expect(findSignal(candles, 'US', 'day').zone).toBeNull()
})

it.each(horizonSchema.options)('copes with few or no candles for %s', (horizon) => {
  const candles = candlesUntil(findInstrument('NSE:TCS')!, signalRules[horizon].timeframe, 5, now)
  for (const some of [[], candles]) {
    expect(findSignal(some, 'IN', horizon)).toMatchObject({
      zone: null,
      receipt: null,
      testedFrom: null,
    })
  }
})
