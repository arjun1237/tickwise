import { describe, expect, it } from 'vitest'

import { defaultPreferences, parsePreferences } from './preferences'

describe('parsePreferences', () => {
  it('keeps valid saved values', () => {
    const saved = { theme: 'light' }
    expect(parsePreferences(saved)).toEqual(saved)
  })

  it.each([undefined, null, 'light', 42, {}, { theme: 'sepia' }])(
    'falls back to the defaults for %j',
    (saved) => {
      expect(parsePreferences(saved)).toEqual(defaultPreferences)
    },
  )

  it('drops settings that no longer exist', () => {
    expect(parsePreferences({ theme: 'light', palette: 'blue-orange' })).toEqual({ theme: 'light' })
  })
})
