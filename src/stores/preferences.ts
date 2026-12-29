import { create } from 'zustand'
import { persist } from 'zustand/middleware'

import { marketSchema, type Market } from '@/lib/schemas/market-data'

export const themes = ['dark', 'light'] as const

export type Theme = (typeof themes)[number]

interface Preferences {
  theme: Theme
  market: Market
}

interface PreferencesStore extends Preferences {
  setTheme: (theme: Theme) => void
  setMarket: (market: Market) => void
}

// The script in index.html reads the same key and shape
export const PREFERENCES_KEY = 'tickwise-preferences'

export const defaultPreferences: Preferences = {
  theme: 'dark',
  market: 'IN',
}

/** Saved data can be old or edited by hand, so unknown values fall back to the defaults. */
export function parsePreferences(saved: unknown): Preferences {
  const { theme, market } = (saved ?? {}) as Record<string, unknown>
  return {
    theme: themes.find((value) => value === theme) ?? defaultPreferences.theme,
    market: marketSchema.options.find((value) => value === market) ?? defaultPreferences.market,
  }
}

export const usePreferences = create<PreferencesStore>()(
  persist(
    (set) => ({
      ...defaultPreferences,
      setTheme: (theme) => set({ theme }),
      setMarket: (market) => set({ market }),
    }),
    {
      name: PREFERENCES_KEY,
      partialize: ({ theme, market }) => ({ theme, market }),
      merge: (saved, current) => ({ ...current, ...parsePreferences(saved) }),
    },
  ),
)
