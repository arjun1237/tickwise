import { describe, expect, it } from 'vitest'

import { sessionOn } from '@/lib/market/sessions'
import type { Candle } from '@/lib/schemas/market-data'

import { macd, rsi } from './momentum'
import type { Series } from './smoothing'
import { ema, sma, supertrend } from './trend'
import { atr, bollingerBands } from './volatility'
import { vwap } from './volume'

const bar = (high: number, low: number, close: number, extra: Partial<Candle> = {}): Candle => ({
  time: 0,
  open: close,
  high,
  low,
  close,
  volume: 1,
  ...extra,
})
const closing = (...closes: number[]) => closes.map((close) => bar(close, close, close))
const round = (series: Series, digits = 4) =>
  series.map((value) => (value === null ? null : Number(value.toFixed(digits))))

const bars = [bar(11, 9, 10), bar(15, 11, 14), bar(16, 14, 15), bar(15, 13, 14), bar(13, 9, 10)]

it('sma averages the last closes', () => {
  expect(sma(closing(1, 2, 3, 7), 3)).toEqual([null, null, 2, 4])
})

it('ema matches the published StockCharts example', () => {
  const candles = closing(
    ...[22.27, 22.19, 22.08, 22.17, 22.18, 22.13, 22.23, 22.43, 22.24, 22.29, 22.15, 22.39],
  )
  expect(round(ema(candles, 10), 2).slice(8)).toEqual([null, 22.22, 22.21, 22.24])
})

describe('rsi', () => {
  it('weighs gains against losses', () => {
    // Average gain and loss: 1 and 0.5, then 0.5 and 1.25
    expect(round(rsi(closing(10, 12, 11, 9), 2))).toEqual([null, null, 66.6667, 28.5714])
  })

  it.each([
    ['only rises', closing(1, 2, 3), 100],
    ['only falls', closing(3, 2, 1), 0],
    ['never moves', closing(2, 2, 2), 50],
  ])('handles a price that %s', (_, candles, expected) => {
    expect(rsi(candles, 2).at(-1)).toBe(expected)
  })
})

it('macd compares two averages and smooths the difference', () => {
  const result = macd(closing(1, 2, 4, 8), 1, 2, 2)
  expect(round(result.macd)).toEqual([null, 0.5, 0.8333, 1.6111])
  expect(round(result.signal)).toEqual([null, null, 0.6667, 1.2963])
  expect(round(result.histogram)).toEqual([null, null, 0.1667, 0.3148])
})

it('atr counts gaps from the previous close', () => {
  // True ranges: 2, 5, 2, 2, 5
  expect(atr(bars, 2)).toEqual([null, 3.5, 2.75, 2.375, 3.6875])
})

it('bollingerBands sit two standard deviations from the average', () => {
  const { upper, middle, lower } = bollingerBands(closing(2, 4, 4, 4, 5, 5, 7, 9), 8)
  expect([upper.at(-1), middle.at(-1), lower.at(-1)]).toEqual([9, 5, 1])
  expect(upper.at(-2)).toBeNull()
})

it('supertrend holds its line against the trend and flips when a close crosses it', () => {
  expect(supertrend(bars, 1, 1)).toEqual({
    line: [12, 8, 13, 13, 16],
    trend: ['down', 'up', 'up', 'up', 'down'],
  })
})

describe('vwap', () => {
  const first = sessionOn('2026-12-01', 'IN').open
  const second = sessionOn('2026-12-02', 'IN').open

  it('weighs prices by volume and starts again each session', () => {
    const candles = [
      bar(11, 9, 10, { time: first, volume: 1 }),
      bar(22, 18, 20, { time: first + 60_000, volume: 3 }),
      bar(33, 27, 30, { time: second, volume: 2 }),
    ]
    expect(vwap(candles, 'IN')).toEqual([10, 17.5, 30])
  })

  it('has no value without volume', () => {
    expect(vwap([bar(11, 9, 10, { time: first, volume: 0 })], 'IN')).toEqual([null])
  })
})

describe('every indicator', () => {
  const start = sessionOn('2026-12-01', 'US').open
  const candles = Array.from({ length: 80 }, (_, i) => {
    const close = 100 + 10 * Math.sin(i / 5) + 3 * Math.sin(i * 2)
    return bar(close + 1 + (i % 3), close - 1 - (i % 2), close, {
      time: start + i * 60_000,
      volume: 100 + i,
    })
  })
  const indicators: Record<string, (candles: Candle[]) => unknown[][]> = {
    sma: (input) => [sma(input, 20)],
    ema: (input) => [ema(input, 20)],
    rsi: (input) => [rsi(input)],
    macd: (input) => Object.values({ ...macd(input) }),
    atr: (input) => [atr(input)],
    bollingerBands: (input) => Object.values({ ...bollingerBands(input) }),
    supertrend: (input) => Object.values({ ...supertrend(input) }),
    vwap: (input) => [vwap(input, 'US')],
  }

  // Backtests rely on this: a value must not use candles that came after it
  it.each(Object.entries(indicators))('%s never looks ahead', (_, run) => {
    const full = run(candles)
    for (let length = 0; length <= candles.length; length++) {
      expect(run(candles.slice(0, length))).toEqual(full.map((series) => series.slice(0, length)))
    }
  })
})
