import { describe, expect, it } from 'vitest'

import { findInstrument } from '@/mocks/fixtures'
import { candlesUntil, quoteAt } from '@/mocks/simulator/prices'
import { timeframeSchema, type Candle } from '@/lib/schemas/market-data'

import { heikinAshi, isIntraday, withQuote } from './candles'
import { sessionOn } from './sessions'

const stock = findInstrument('NSE:RELIANCE')!
const friday = sessionOn('2026-12-18', 'IN')
const monday = sessionOn('2026-12-21', 'IN')

const prices = ({ time, open, high, low, close }: Candle) => ({ time, open, high, low, close })

describe('withQuote', () => {
  // Each case plays live quotes on top of loaded candles, then loads the candles again
  it.each([
    ['during a session', friday.open + 35_000, friday.open + 70 * 60_000],
    ['up to the close', friday.close - 10 * 60_000, friday.close + 60_000],
    ['into the next session', friday.close, monday.open + 7 * 60_000],
  ])('ends with the same candle as a fresh load, %s', (_, from, to) => {
    for (const timeframe of timeframeSchema.options) {
      let candles = candlesUntil(stock, timeframe, 500, from)
      for (let now = from; now <= to; now += 5_000) {
        if (now > friday.close + 60_000 && now < monday.open) now = monday.open
        candles = withQuote(candles, quoteAt(stock, now), timeframe, 'IN')
      }
      const fresh = candlesUntil(stock, timeframe, 500, to)
      expect(prices(candles.at(-1)!)).toEqual(prices(fresh.at(-1)!))
      if (timeframe === '1D') expect(candles.at(-1)!.volume).toBe(fresh.at(-1)!.volume)
      if (isIntraday(timeframe)) {
        const total = (list: Candle[]) =>
          list.reduce((sum, { time, volume }) => (time >= monday.open ? sum + volume : sum), 0)
        expect(total(candles)).toBe(total(fresh))
      }
    }
  })

  it('ignores a quote from before the last candle', () => {
    const old = quoteAt(stock, friday.close)
    for (const timeframe of timeframeSchema.options) {
      const candles = candlesUntil(stock, timeframe, 5, monday.open + 60_000)
      const result = withQuote(candles, old, timeframe, 'IN')
      if (timeframe !== '1M') expect(result).toBe(candles)
      expect(result).toHaveLength(candles.length)
    }
  })

  it('has nothing to update without candles', () => {
    expect(withQuote([], quoteAt(stock, friday.close), '1D', 'IN')).toEqual([])
  })
})

it('heikinAshi averages each candle with the one before', () => {
  const candle = { time: 1, open: 10, high: 14, low: 8, close: 12, volume: 5 }
  expect(
    heikinAshi([candle, { time: 2, open: 12, high: 20, low: 12, close: 20, volume: 6 }]),
  ).toEqual([
    { time: 1, open: 11, high: 14, low: 8, close: 11, volume: 5 },
    { time: 2, open: 11, high: 20, low: 11, close: 16, volume: 6 },
  ])
})
