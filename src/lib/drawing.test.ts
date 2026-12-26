import { expect, it } from 'vitest'

import { inkSchema, toMoment } from './drawing'

it('ties a place to its candle, also outside the candles', () => {
  const times = [10, 20, 40]
  expect(toMoment(times, 1.25)).toEqual({ time: 20, offset: 0.25 })
  expect(toMoment(times, 5.5)).toEqual({ time: 40, offset: 3.5 })
  expect(toMoment(times, -2)).toEqual({ time: 10, offset: -2 })
})

it('replaces a saved colour it cannot read', () => {
  const custom = `#${'12ab9F'}`
  expect(inkSchema.parse('gold')).toBe('gold')
  expect(inkSchema.parse(custom)).toBe(custom)
  for (const bad of [undefined, 'toString', 'red', `${custom};`]) {
    expect(inkSchema.parse(bad)).toBe('pink')
  }
})
