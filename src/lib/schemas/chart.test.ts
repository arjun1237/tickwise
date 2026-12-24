import { describe, expect, it } from 'vitest'

import { chartSetupSchema, defaultSetups, isSameSetup, parseHorizons } from './chart'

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

describe('parseHorizons', () => {
  const line = { type: 'line', timeframe: '15m', indicators: ['macd'] }

  it.each([undefined, null, 'day', {}, { horizon: 'decade', setups: 'none' }])(
    'starts on Month with the defaults for %j',
    (saved) => {
      expect(parseHorizons(saved)).toEqual({ horizon: 'month', setups: defaultSetups })
    },
  )

  it("keeps each horizon's own setup and fills in the missing ones", () => {
    expect(parseHorizons({ horizon: 'day', setups: { day: line } })).toEqual({
      horizon: 'day',
      setups: { ...defaultSetups, day: line },
    })
  })

  it("replaces unknown values with that horizon's defaults", () => {
    const { setups } = parseHorizons({ setups: { year: { type: 'line', timeframe: '2h' } } })
    expect(setups.year).toEqual({ ...defaultSetups.year, type: 'line' })
  })

  it('moves the setup saved before there were horizons to Month', () => {
    expect(parseHorizons({ setup: line })).toEqual({
      horizon: 'month',
      setups: { ...defaultSetups, month: line },
    })
  })
})

describe('isSameSetup', () => {
  const { month, year } = defaultSetups

  it('compares the values', () => {
    expect(isSameSetup(month, structuredClone(month))).toBe(true)
    expect(isSameSetup(month, year)).toBe(false)
    expect(isSameSetup(month, { ...month, indicators: ['ema20', 'ema50'] })).toBe(false)
  })
})
