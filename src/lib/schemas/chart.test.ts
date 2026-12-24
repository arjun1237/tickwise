import { describe, expect, it } from 'vitest'

import { chartSetupSchema } from './chart'

const defaults = { type: 'candles', timeframe: '1D', indicators: ['ema20', 'ema50', 'rsi'] }

describe('chartSetupSchema', () => {
  it('keeps a valid setup, even without indicators', () => {
    const setup = { type: 'line', timeframe: '5m', indicators: [] }
    expect(chartSetupSchema.parse(setup)).toEqual(setup)
  })

  it.each([undefined, null, 'line', {}, { type: 'bars', timeframe: '2h', indicators: 'rsi' }])(
    'falls back to the defaults for %j',
    (saved) => {
      expect(chartSetupSchema.parse(saved)).toEqual(defaults)
    },
  )

  it('drops unknown and repeated indicators and puts the rest in order', () => {
    const { indicators } = chartSetupSchema.parse({ indicators: ['rsi', 'gone', 'ema20', 'rsi'] })
    expect(indicators).toEqual(['ema20', 'rsi'])
  })
})
