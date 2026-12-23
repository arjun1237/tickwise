import { describe, expect, it } from 'vitest'

import { defaultPreferences, parsePreferences } from './preferences'

describe('parsePreferences', () => {
  it('keeps valid saved values', () => {
    const saved = { theme: 'light', market: 'US', level: 'pro' }
    expect(parsePreferences(saved)).toEqual(saved)
  })

  it.each([undefined, null, 'light', 42, {}, { theme: 'sepia', market: 'UK', level: 'expert' }])(
    'falls back to the defaults for %j',
    (saved) => {
      expect(parsePreferences(saved)).toEqual(defaultPreferences)
    },
  )

  it('drops settings that no longer exist', () => {
    expect(parsePreferences({ palette: 'blue-orange' })).toEqual(defaultPreferences)
  })

  it('keeps the settings saved before newer ones were added', () => {
    expect(parsePreferences({ theme: 'light' })).toEqual({ ...defaultPreferences, theme: 'light' })
  })
})
