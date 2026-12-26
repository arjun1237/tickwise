import { expect, it } from 'vitest'

import { indicatorSchema } from '@/lib/schemas/chart'
import type { Candle } from '@/lib/schemas/market-data'

import { placeInPanes, plot, pricePlot } from './plots'

const colors = {
  accent: 'accent',
  text: 'text',
  strongText: 'strong',
  up: 'up',
  down: 'down',
  movingAverage: 'average',
  warning: 'warning',
}

const candles = Array.from({ length: 30 }, (_, i): Candle => {
  const close = 100 + Math.sin(i) * 5
  const open = 100 + Math.sin(i - 1) * 5
  return {
    time: Date.UTC(2026, 0, i + 1),
    open,
    close,
    high: Math.max(open, close) + 1,
    low: Math.min(open, close) - 1,
    volume: 1000,
  }
})

it('marks the real price on Heikin-Ashi candles, whose closes are averages', () => {
  const real = candles.at(-1)!.close
  const price = pricePlot(candles, 'heikin-ashi', colors, String)
  expect(price).toMatchObject({ kind: 'candles', levels: [{ value: real, showOnAxis: true }] })
  expect(price.data.at(-1)).not.toMatchObject({ close: real })
})

it('gives indicators with their own scale a pane each, and draws the others over the price', () => {
  const plots = indicatorSchema.options.map((id) => plot(id, candles, 'US', colors))
  const panes = new Map(placeInPanes(plots, 1).map(({ id, pane }) => [id, pane]))
  expect(panes.get('ema20')).toBe(0)
  expect(panes.get('bollinger-upper')).toBe(0)
  expect(panes.get('rsi')).toBe(1)
  expect(panes.get('macd-histogram')).toBe(2)
  expect(panes.get('atr')).toBe(3)
})
