import { Dexie, type EntityTable } from 'dexie'

import type { Call } from '@/lib/practice/score'
import type { ChartSetup } from '@/lib/schemas/chart'
import type { Thesis } from '@/lib/thesis/thesis'

export interface WatchedStock {
  symbol: string
  addedAt: number
  /** When it was added. Missing for stocks from before this was saved, or if it didn't load. */
  price?: number
  /** Why the user watches it */
  note?: string
}

interface SavedLayout {
  name: string
  setup: ChartSetup
  savedAt: number
}

/** A call made in the Time Machine. */
export interface SavedCall extends Call {
  id: number
  madeAt: number
}

/** What the user saves in this browser. Changing the tables needs a new version number. */
export const db = new Dexie('tickwise') as Dexie & {
  watchlist: EntityTable<WatchedStock, 'symbol'>
  layouts: EntityTable<SavedLayout, 'name'>
  calls: EntityTable<SavedCall, 'id'>
  theses: EntityTable<Thesis, 'symbol'>
}

db.version(1).stores({ watchlist: 'symbol, addedAt' })
db.version(2).stores({ layouts: 'name, savedAt' })
db.version(3).stores({ calls: '++id' })
db.version(4).stores({ theses: 'symbol, startedAt' })
