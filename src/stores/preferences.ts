import { create } from 'zustand'
import { persist } from 'zustand/middleware'

import { marketSchema, type Market } from '@/lib/schemas/market-data'

export const themes = ['dark', 'light'] as const

export type Theme = (typeof themes)[number]

export const levels = ['beginner', 'pro'] as const

/** How much detail to show. */
export type Level = (typeof levels)[number]

interface Preferences {
  theme: Theme
  market: Market
  level: Level
}

interface PreferencesStore extends Preferences {
  setTheme: (theme: Theme) => void
  setMarket: (market: Market) => void
  setLevel: (level: Level) => void
}

// The script in index.html reads the same key and shape
export const PREFERENCES_KEY = 'tickwise-preferences'

export const defaultPreferences: Preferences = {
  theme: 'dark',
  market: 'IN',
  level: 'beginner',
}

/** Saved data can be old or edited by hand, so unknown values fall back to the defaults. */
export function parsePreferences(saved: unknown): Preferences {
  const { theme, market, level } = (saved ?? {}) as Record<string, unknown>
  return {
    theme: themes.find((value) => value === theme) ?? defaultPreferences.theme,
    market: marketSchema.options.find((value) => value === market) ?? defaultPreferences.market,
    level: levels.find((value) => value === level) ?? defaultPreferences.level,
  }
}

export const usePreferences = create<PreferencesStore>()(
  persist(
    (set) => ({
      ...defaultPreferences,
      setTheme: (theme) => set({ theme }),
      setMarket: (market) => set({ market }),
      setLevel: (level) => set({ level }),
    }),
    {
      name: PREFERENCES_KEY,
      partialize: ({ theme, market, level }) => ({ theme, market, level }),
      merge: (saved, current) => ({ ...current, ...parsePreferences(saved) }),
    },
  ),
)
