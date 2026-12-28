import { useLiveQuery } from 'dexie-react-hooks'

import type { Market } from '@/lib/schemas/market-data'
import { readScreen } from '@/lib/screener/filters'

import { db, type SavedScreen } from './db'

/**
 * Saved screens of a market, newest first, or undefined while they load. `blocked` if the
 * browser doesn't allow storage, as filtering works without it.
 */
export function useScreens(market: Market): SavedScreen[] | 'blocked' | undefined {
  return useLiveQuery(async () => {
    try {
      const all = await db.screens.orderBy('savedAt').reverse().toArray()
      return all
        .filter((saved) => saved.market === market)
        .map((saved) => ({ ...saved, screen: readScreen(saved.screen) }))
    } catch {
      return 'blocked' as const
    }
  }, [market])
}

/** Replaces the screen of the same market that already has this name, if any. */
export const saveScreen = (screen: SavedScreen) => db.screens.put(screen)

export const deleteScreen = ({ market, name }: SavedScreen) => db.screens.delete([market, name])

/** Remembers what matches now, to tell later which ones joined and left. */
export const markScreenSeen = ({ market, name }: SavedScreen, symbols: string[]) =>
  db.screens.update([market, name], { seen: { at: Date.now(), symbols } })
