import { describe, expect, it } from 'vitest'

import { defaultPreferences, parsePreferences } from './preferences'

describe('parsePreferences', () => {
  it('keeps valid saved values', () => {
    const saved = { theme: 'light', market: 'US' }
    expect(parsePreferences(saved)).toEqual(saved)
  })

  it.each([undefined, null, 'light', 42, {}, { theme: 'sepia', market: 'UK' }])(
    'falls back to the defaults for %j',
    (saved) => {
      expect(parsePreferences(saved)).toEqual(defaultPreferences)
    },
  )

  it('drops settings that no longer exist', () => {
    expect(parsePreferences({ palette: 'blue-orange' })).toEqual(defaultPreferences)
    // The choice between Beginner and Pro. The settings beside it stay.
    const kept = { theme: 'light', market: 'US' }
    expect(parsePreferences({ ...kept, level: 'beginner' })).toEqual(kept)
  })

  it('keeps the settings saved before newer ones were added', () => {
    expect(parsePreferences({ theme: 'light' })).toEqual({ ...defaultPreferences, theme: 'light' })
  })
})
