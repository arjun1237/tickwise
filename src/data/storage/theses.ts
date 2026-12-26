import { useLiveQuery } from 'dexie-react-hooks'

import type { Thesis } from '@/lib/thesis/thesis'

import { db } from './db'

/** Theses, newest first, or undefined while they load. Throws if the browser blocks storage. */
export function useTheses() {
  const result = useSavedTheses()
  if (result && 'error' in result) {
    throw new Error("Couldn't read the theses", { cause: result.error })
  }
  return result?.theses
}

/** The same, but none if the browser blocks storage. For parts that every page has. */
export function useThesesIfAny(): Thesis[] {
  const result = useSavedTheses()
  return (result && 'theses' in result && result.theses) || []
}

function useSavedTheses() {
  return useLiveQuery(async () => {
    try {
      return { theses: await db.theses.orderBy('startedAt').reverse().toArray() }
    } catch (error) {
      // As in `useWatchlist`: without this, trying again would never open the database
      db.close({ disableAutoOpen: false })
      return { error }
    }
  })
}

/** Adds a thesis or replaces the one for the same stock. */
export const saveThesis = (thesis: Thesis) => db.theses.put(thesis)

export const deleteThesis = (symbol: string) => db.theses.delete(symbol)

/** Remembers that the user has looked at these breaks, by kind and time. */
export const markSeen = (symbol: string, breaks: Map<string, number>) =>
  db.theses
    .where('symbol')
    .equals(symbol)
    .modify((thesis) => {
      for (const condition of thesis.conditions) {
        condition.seen = breaks.get(condition.kind) ?? condition.seen
      }
    })
