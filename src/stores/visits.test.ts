import { expect, it } from 'vitest'

import { parseVisits } from './visits'

const latest = {
  at: 1,
  stocks: { 'NSE:TCS': { price: 100, low: 90, high: 110, inZone: false, day: 0 } },
}

it('keeps saved visits', () => {
  const saved = { IN: { latest, before: null } }
  expect(parseVisits(saved)).toEqual(saved)
})

it('starts afresh when it cannot read them', () => {
  expect(parseVisits(undefined)).toEqual({})
  expect(parseVisits({ IN: { latest: { at: 'x' } } })).toEqual({})
})
