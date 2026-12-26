import { useLiveQuery } from 'dexie-react-hooks'

import type { Market } from '@/lib/schemas/market-data'

import { db, type SavedScreen } from './db'

/** Saved screens of a market, newest first, or undefined while they load. Throws if storage is blocked. */
export function useScreens(market: Market) {
  const result = useLiveQuery(async () => {
    try {
      const all = await db.screens.orderBy('savedAt').reverse().toArray()
      return { screens: all.filter((screen) => screen.market === market) }
    } catch (error) {
      // As in `useWatchlist`: without this, trying again would never open the database
      db.close({ disableAutoOpen: false })
      return { error }
    }
  }, [market])
  if (result && 'error' in result) {
    throw new Error("Couldn't read the saved screens", { cause: result.error })
  }
  return result?.screens
}

/** Replaces the screen of the same market that already has this name, if any. */
export const saveScreen = (screen: SavedScreen) => db.screens.put(screen)

export const deleteScreen = ({ market, name }: SavedScreen) => db.screens.delete([market, name])

/** Remembers which stocks match now, to tell later which ones joined and left. */
export const markScreenSeen = ({ market, name }: SavedScreen, symbols: string[]) =>
  db.screens.update([market, name], { seen: { at: Date.now(), symbols } })
