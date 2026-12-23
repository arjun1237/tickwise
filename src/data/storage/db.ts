import { Dexie, type EntityTable } from 'dexie'

interface WatchedStock {
  symbol: string
  addedAt: number
}

/** What the user saves in this browser. Changing the tables needs a new version number. */
export const db = new Dexie('tickwise') as Dexie & {
  watchlist: EntityTable<WatchedStock, 'symbol'>
}

db.version(1).stores({ watchlist: 'symbol, addedAt' })
