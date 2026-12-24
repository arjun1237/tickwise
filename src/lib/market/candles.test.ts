import { describe, expect, it } from 'vitest'

import { findInstrument } from '@/mocks/fixtures'
import { candlesUntil, quoteAt } from '@/mocks/simulator/prices'
import { timeframeSchema, type Candle } from '@/lib/schemas/market-data'

import { finishedCandles, heikinAshi, isIntraday, withQuote } from './candles'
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

describe('finishedCandles', () => {
  const MINUTE = 60_000
  // Christmas is a holiday, so Thursday is the last session of its week
  const thursday = sessionOn('2026-12-24', 'IN')
  const newYearsEve = sessionOn('2026-12-31', 'IN')

  it.each([
    ['5m', 'inside a candle', friday.open + 7 * MINUTE, false],
    ['5m', 'as a candle ends', friday.open + 10 * MINUTE - 1, false],
    ['1h', 'after a last candle that the close cut short', friday.close, true],
    ['1D', 'during a session', friday.close - MINUTE, false],
    ['1D', 'at the close', friday.close, true],
    ['1D', 'before the next open', monday.open - MINUTE, true],
    ['1W', 'in the middle of a week', monday.close, false],
    ['1W', 'during the last session of a week', friday.close - MINUTE, false],
    ['1W', 'after the last session of a week', friday.close, true],
    ['1W', 'after the last session before a holiday', thursday.close, true],
    ['1M', 'before the month is over', thursday.close, false],
    ['1M', 'after the last session of a month', newYearsEve.close, true],
  ] as const)('%s %s', (timeframe, _, now, isFinished) => {
    const candles = candlesUntil(stock, timeframe, 5, now)
    expect(finishedCandles(candles, timeframe, 'IN', now)).toEqual(
      isFinished ? candles : candles.slice(0, -1),
    )
  })

  it('accepts an empty list', () => {
    expect(finishedCandles([], '1D', 'IN', friday.close)).toEqual([])
  })
})
