import { useLiveQuery } from 'dexie-react-hooks'

import { chartSetupSchema, type ChartSetup } from '@/lib/schemas/chart'

import { db } from './db'

/**
 * Saved chart layouts, oldest first, or undefined while they load. Empty if the browser
 * blocks storage, as the chart works without them.
 */
export function useLayouts() {
  return useLiveQuery(async () => {
    try {
      const saved = await db.layouts.orderBy('savedAt').toArray()
      return saved.map(({ name, setup }) => ({ name, setup: chartSetupSchema.parse(setup) }))
    } catch {
      return []
    }
  })
}

/** Replaces the layout that already has this name, if any. */
export const saveLayout = (name: string, setup: ChartSetup) =>
  db.layouts.put({ name, setup, savedAt: Date.now() })

export const deleteLayout = (name: string) => db.layouts.delete(name)
