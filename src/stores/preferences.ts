import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export const themes = ['dark', 'light'] as const

export type Theme = (typeof themes)[number]

interface Preferences {
  theme: Theme
}

interface PreferencesStore extends Preferences {
  setTheme: (theme: Theme) => void
}

// The script in index.html reads the same key and shape
export const PREFERENCES_KEY = 'tickwise-preferences'

export const defaultPreferences: Preferences = { theme: 'dark' }

/** Saved data can be old or edited by hand, so unknown values fall back to the defaults. */
export function parsePreferences(saved: unknown): Preferences {
  const { theme } = (saved ?? {}) as Record<string, unknown>
  return {
    theme: themes.find((value) => value === theme) ?? defaultPreferences.theme,
  }
}

export const usePreferences = create<PreferencesStore>()(
  persist(
    (set) => ({
      ...defaultPreferences,
      setTheme: (theme) => set({ theme }),
    }),
    {
      name: PREFERENCES_KEY,
      partialize: ({ theme }) => ({ theme }),
      merge: (saved, current) => ({ ...current, ...parsePreferences(saved) }),
    },
  ),
)
