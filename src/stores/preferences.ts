import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export const themes = ['dark', 'light'] as const
export const palettes = ['green-red', 'blue-orange'] as const

export type Theme = (typeof themes)[number]
export type Palette = (typeof palettes)[number]

interface Preferences {
  theme: Theme
  /** Colours for price moves. Blue/orange is safe for colour-blind users. */
  palette: Palette
}

interface PreferencesStore extends Preferences {
  setTheme: (theme: Theme) => void
  setPalette: (palette: Palette) => void
}

// The script in index.html reads the same key and shape
export const PREFERENCES_KEY = 'tickwise-preferences'

export const defaultPreferences: Preferences = { theme: 'dark', palette: 'green-red' }

/** Saved data can be old or edited by hand, so unknown values fall back to the defaults. */
export function parsePreferences(saved: unknown): Preferences {
  const { theme, palette } = (saved ?? {}) as Record<string, unknown>
  return {
    theme: themes.find((value) => value === theme) ?? defaultPreferences.theme,
    palette: palettes.find((value) => value === palette) ?? defaultPreferences.palette,
  }
}

export const usePreferences = create<PreferencesStore>()(
  persist(
    (set) => ({
      ...defaultPreferences,
      setTheme: (theme) => set({ theme }),
      setPalette: (palette) => set({ palette }),
    }),
    {
      name: PREFERENCES_KEY,
      partialize: ({ theme, palette }) => ({ theme, palette }),
      merge: (saved, current) => ({ ...current, ...parsePreferences(saved) }),
    },
  ),
)
