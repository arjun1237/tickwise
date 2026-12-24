import { describe, expect, it } from 'vitest'

import { indicatorSchema } from '@/lib/schemas/chart'
import type { Candle } from '@/lib/schemas/market-data'

import { leaning, readIndicator, type Reading } from './readings'

/** Candles that each reach 1 above and below their close. */
const closing = (closes: number[], range = 1): Candle[] =>
  closes.map((close, i) => ({
    time: i * 86_400_000,
    open: close,
    high: close + range,
    low: close - range,
    close,
    volume: 1,
  }))
const steps = (count: number, from: number, step: number) =>
  Array.from({ length: count }, (_, i) => from + i * step)

const rising = closing(steps(250, 100, 1))
const falling = closing(steps(250, 400, -1))
const read = (id: Parameters<typeof readIndicator>[0], candles: Candle[]) =>
  readIndicator(id, candles, 'IN')

it('needs history for every indicator', () => {
  for (const id of indicatorSchema.options) expect(read(id, [])).toBeNull()
  expect(read('sma200', rising.slice(0, 199))).toBeNull()
  expect(read('sma200', rising.slice(0, 200))).not.toBeNull()
})

it.each(['ema20', 'ema50', 'sma200', 'supertrend', 'rsi'] as const)(
  '%s points the way of a steady trend',
  (id) => {
    expect(leaning(read(id, rising)!)).toBe('up')
    expect(leaning(read(id, falling)!)).toBe('down')
  },
)

describe('an average', () => {
  const flat = steps(30, 100, 0)

  it('counts the candles since the price crossed it', () => {
    expect(read('ema20', closing([...flat, 90, 110, 111, 112]))).toMatchObject({
      side: 'above',
      candles: 3,
    })
    expect(read('ema20', closing([...flat, 110, 90]))).toMatchObject({ side: 'below', candles: 1 })
  })

  it('points nowhere while an ordinary candle could cross it', () => {
    const reading = read('ema20', closing([...flat, 100.1]))!
    expect(reading).toMatchObject({ side: 'near' })
    expect(leaning(reading)).toBe('neither')
  })
})

it('says when the price is outside the Bollinger Bands', () => {
  const base = steps(40, 100, 0).map((value, i) => value + (i % 2))
  expect(read('bollinger', closing([...base, 110]))).toMatchObject({ place: 'above', pace: 'wild' })
  expect(read('bollinger', closing([...base, 90]))).toMatchObject({ place: 'below' })
  expect(read('bollinger', closing(base))).toMatchObject({ place: 'inside', pace: 'usual' })
})

it('compares the size of the moves with the usual size', () => {
  const calm = closing(steps(80, 100, 0), 1)
  const wild = closing(steps(20, 100, 0), 5)
  expect(read('atr', [...calm, ...wild])).toMatchObject({ pace: 'wild' })
  expect(
    read('atr', [...closing(steps(80, 100, 0), 5), ...closing(steps(40, 100, 0), 1)]),
  ).toMatchObject({ pace: 'calm' })
  expect(read('atr', calm)).toEqual({ kind: 'atr', share: 0.02, pace: 'usual' })
})

it.each([
  [2, 1, 'up'],
  [1, 2, 'neither'],
  [-1, -2, 'neither'],
  [-2, -1, 'down'],
])('MACD at %d with its signal at %d points %s', (value, signal, way) => {
  const reading: Reading = { kind: 'macd', value, signal }
  expect(leaning(reading)).toBe(way)
})
