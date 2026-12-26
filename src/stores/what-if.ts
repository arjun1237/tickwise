import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { z } from 'zod'

import type { Market } from '@/lib/schemas/market-data'
import { limits, spans, startWanted, type Span } from '@/lib/valuation/what-if'

interface Saved {
  /** The yearly return the user wants. Differs by market, like interest rates and inflation. */
  wanted: Record<Market, number>
  span: Span
}

interface WhatIfStore extends Saved {
  change: (change: Partial<Saved>) => void
}

export const whatIfStart: Saved = { wanted: startWanted, span: 10 }

/** Saved data can be old or edited by hand, so unknown values fall back to the start. */
export function parseWhatIf(saved: unknown): Saved {
  const wanted = (market: Market) =>
    z.number().min(limits.wanted.min).max(limits.wanted.max).catch(startWanted[market])
  return z
    .object({
      wanted: z.object({ IN: wanted('IN'), US: wanted('US') }).catch(startWanted),
      span: z.literal(spans).catch(whatIfStart.span),
    })
    .catch(whatIfStart)
    .parse(saved)
}

/**
 * What the user asks of any stock, so that every stock is held to the same. The growth and the
 * P/E belong to one stock and aren't saved.
 */
export const useWhatIfStore = create<WhatIfStore>()(
  persist((set) => ({ ...whatIfStart, change: (change) => set(change) }), {
    name: 'tickwise-what-if',
    partialize: ({ wanted, span }) => ({ wanted, span }),
    merge: (saved, current) => ({ ...current, ...parseWhatIf(saved) }),
  }),
)
