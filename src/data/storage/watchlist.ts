import { useLiveQuery } from 'dexie-react-hooks'

import { db, type Watched } from './db'

export type { Watched }

/**
 * What is watched, oldest first, or undefined while it loads. Follows other tabs too.
 * Throws if the browser blocks storage.
 */
export function useWatchlist() {
  const result = useLiveQuery(async () => {
    try {
      return { watched: await db.watchlist.orderBy('addedAt').toArray() }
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
  return result?.watched
}

/** Whether an instrument is watched. False if the browser blocks storage, so pages still work. */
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

/** Adds an instrument, or puts back one that was removed with its date, price and note. */
export const watch = (item: Watched) => db.watchlist.put(item)

/** Changes nothing if it isn't watched any more. */
export const updateWatched = (symbol: string, change: Pick<Watched, 'price' | 'note'>) =>
  db.watchlist.update(symbol, change)

/** Removes an instrument and returns what was saved, so it can be put back. */
export async function unwatch(symbol: string) {
  const saved = await db.watchlist.get(symbol)
  await db.watchlist.delete(symbol)
  return saved
}
