import { useLiveQuery } from 'dexie-react-hooks'

import { db } from './db'

/**
 * Watched symbols, oldest first, or undefined while they load. Follows other tabs too.
 * Throws if the browser blocks storage.
 */
export function useWatchlist() {
  const result = useLiveQuery(async () => {
    try {
      const saved = await db.watchlist.orderBy('addedAt').toArray()
      return { symbols: saved.map(({ symbol }) => symbol) }
    } catch (error) {
      // Dexie ignores a database that won't open, which would look like loading forever
      // Forget the failed attempt, so trying again opens it afresh
      db.close({ disableAutoOpen: false })
      return { error }
    }
  })
  if (result && 'error' in result) {
    throw new Error("Couldn't read the watchlist", { cause: result.error })
  }
  return result?.symbols
}

/** Whether a stock is watched. False if the browser blocks storage, so pages still work. */
export function useIsWatched(symbol: string) {
  return useLiveQuery(
    async () => {
      try {
        return (await db.watchlist.get(symbol)) !== undefined
      } catch {
        return false
      }
    },
    [symbol],
    false,
  )
}

export async function setWatched(symbol: string, watched: boolean) {
  if (watched) await db.watchlist.put({ symbol, addedAt: Date.now() })
  else await db.watchlist.delete(symbol)
}
