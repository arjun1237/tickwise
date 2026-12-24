import { Dexie, type EntityTable } from 'dexie'

import type { ChartSetup } from '@/lib/schemas/chart'

interface WatchedStock {
  symbol: string
  addedAt: number
}

interface SavedLayout {
  name: string
  setup: ChartSetup
  savedAt: number
}

/** What the user saves in this browser. Changing the tables needs a new version number. */
export const db = new Dexie('tickwise') as Dexie & {
  watchlist: EntityTable<WatchedStock, 'symbol'>
  layouts: EntityTable<SavedLayout, 'name'>
}

db.version(1).stores({ watchlist: 'symbol, addedAt' })
db.version(2).stores({ layouts: 'name, savedAt' })
