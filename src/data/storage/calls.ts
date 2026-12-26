import { useLiveQuery } from 'dexie-react-hooks'

import type { Call } from '@/lib/practice/score'

import { db, type SavedCall } from './db'

export type { SavedCall }

/**
 * Calls made in the Time Machine, newest first, or undefined while they load. Throws if the
 * browser blocks storage.
 */
export function useCalls() {
  const result = useLiveQuery(async () => {
    try {
      return { calls: await db.calls.reverse().toArray() }
    } catch (error) {
      // As in `useWatchlist`: without this, trying again would never open the database
      db.close({ disableAutoOpen: false })
      return { error }
    }
  })
  if (result && 'error' in result) {
    throw new Error("Couldn't read the practice calls", { cause: result.error })
  }
  return result?.calls
}

export const saveCall = (call: Call) => db.calls.add({ ...call, madeAt: Date.now() })

export const deleteCalls = () => db.calls.clear()
