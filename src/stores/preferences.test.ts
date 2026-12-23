import { describe, expect, it } from 'vitest'

import { defaultPreferences, parsePreferences } from './preferences'

describe('parsePreferences', () => {
  it('keeps valid saved values', () => {
    const saved = { theme: 'light', palette: 'blue-orange' }
    expect(parsePreferences(saved)).toEqual(saved)
  })

  it.each([undefined, null, 'light', 42, {}, { theme: 'sepia', palette: 7 }])(
    'falls back to the defaults for %j',
    (saved) => {
      expect(parsePreferences(saved)).toEqual(defaultPreferences)
    },
  )

  it('keeps the valid half when the other is broken', () => {
    expect(parsePreferences({ theme: 'light', palette: 'pink' })).toEqual({
      theme: 'light',
      palette: 'green-red',
    })
  })
})
