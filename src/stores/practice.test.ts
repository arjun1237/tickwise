import { expect, it } from 'vitest'

import { parsePracticeChart } from './practice'

it('keeps a saved chart, with its indicators in order', () => {
  const types = { week: 'line', month: 'heikin-ashi', year: 'candles' }
  expect(parsePracticeChart({ types, indicators: ['rsi', 'ema20'] })).toEqual({
    types,
    indicators: ['ema20', 'rsi'],
  })
})

it('replaces what it cannot read, and leaves out indicators that need shorter candles', () => {
  const types = { week: 'candles', month: 'candles', year: 'line' }
  expect(parsePracticeChart(undefined)).toEqual({ types, indicators: [] })
  expect(parsePracticeChart({ types: { week: 'pie' }, indicators: ['vwap', 'x', 'atr'] })).toEqual({
    types,
    indicators: ['atr'],
  })
})
