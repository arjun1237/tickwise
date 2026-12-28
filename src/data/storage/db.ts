import { Dexie, type EntityTable, type Table } from 'dexie'

import type { Alert } from '@/lib/alerts/alerts'
import type { SavedInstrument } from '@/lib/market/instruments'
import type { Call } from '@/lib/practice/score'
import type { ChartSetup } from '@/lib/schemas/chart'
import type { Market } from '@/lib/schemas/market-data'
import type { OldScreen, Screen } from '@/lib/screener/filters'
import type { Thesis } from '@/lib/thesis/thesis'

/** A stock, an ETF or an index */
export interface Watched extends SavedInstrument {
  addedAt: number
  /** When it was added. Missing for those from before this was saved, or if it didn't load. */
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

/** Filters under a name. They belong to one market, as what is usual differs between them. */
export interface SavedScreen {
  market: Market
  name: string
  screen: Screen
  savedAt: number
  /** The stocks or ETFs that matched when the user last looked */
  seen: { at: number; symbols: string[] }
}

type StoredScreen = Omit<SavedScreen, 'screen'> & { screen: Screen | OldScreen }

/** What the user saves in this browser. Changing the tables needs a new version number. */
export const db = new Dexie('tickwise') as Dexie & {
  watchlist: EntityTable<Watched, 'symbol'>
  layouts: EntityTable<SavedLayout, 'name'>
  calls: EntityTable<SavedCall, 'id'>
  theses: EntityTable<Thesis, 'symbol'>
  screens: Table<StoredScreen, [Market, string]>
  alerts: EntityTable<Alert, 'id'>
}

db.version(1).stores({ watchlist: 'symbol, addedAt' })
db.version(2).stores({ layouts: 'name, savedAt' })
db.version(3).stores({ calls: '++id' })
db.version(4).stores({ theses: 'symbol, startedAt' })
db.version(5).stores({ screens: '[market+name], savedAt' })
db.version(6).stores({ alerts: 'id, createdAt' })
