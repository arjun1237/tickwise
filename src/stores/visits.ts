import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { z } from 'zod'

import { addVisit, type Visit, type Visits } from '@/lib/market/watching'
import { marketSchema, type Market } from '@/lib/schemas/market-data'

interface VisitStore {
  visits: Partial<Record<Market, Visits>>
  look: (market: Market, visit: Visit) => void
}

/** Prices change every second, but what was last seen doesn't need to be that exact. */
const SAVE_EVERY = 60_000

const visitSchema = z.object({
  at: z.number(),
  stocks: z.record(
    z.string(),
    z.object({
      price: z.number().positive(),
      low: z.number().positive(),
      high: z.number().positive(),
      inZone: z.boolean(),
      day: z.number(),
    }),
  ),
})
const visitsSchema = z.partialRecord(
  marketSchema,
  z.object({ latest: visitSchema, before: visitSchema.nullable() }),
)

/** Saved data can be old or edited by hand. Without it, the next look counts as the first. */
export const parseVisits = (saved: unknown): VisitStore['visits'] =>
  visitsSchema.catch({}).parse(saved)

/** What the watchlist looked like on the last visits, to tell what changed since. */
export const useVisits = create<VisitStore>()(
  persist(
    (set) => ({
      visits: {},
      look: (market, visit) =>
        set((state) => {
          const known = state.visits[market]
          const hasNewStock = Object.keys(visit.stocks).some((s) => !known?.latest.stocks[s])
          if (known && !hasNewStock && visit.at - known.latest.at < SAVE_EVERY) return state
          return { visits: { ...state.visits, [market]: addVisit(known ?? null, visit) } }
        }),
    }),
    {
      name: 'tickwise-visits',
      partialize: ({ visits }) => ({ visits }),
      merge: (saved, current) => ({
        ...current,
        visits: parseVisits((saved as Partial<VisitStore> | undefined)?.visits),
      }),
    },
  ),
)
