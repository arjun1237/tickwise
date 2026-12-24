import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { z } from 'zod'

import type { Market } from '@/lib/schemas/market-data'

/** Money in the currency of a market. Null when the user emptied the field. */
export interface RiskAmounts {
  invest: number | null
  /** The most the user can accept to lose */
  limit: number | null
}

interface RiskStore {
  amounts: Record<Market, RiskAmounts>
  change: (market: Market, change: Partial<RiskAmounts>) => void
}

/** Only examples, to show how the check works. */
export const exampleAmounts: Record<Market, RiskAmounts> = {
  IN: { invest: 50_000, limit: 2_500 },
  US: { invest: 1_000, limit: 50 },
}

const amountSchema = z.number().positive().nullable()

/** Saved data can be old or edited by hand, so unknown values fall back to the examples. */
export function parseRiskAmounts(saved: unknown): Record<Market, RiskAmounts> {
  const parse = (market: Market) => {
    const example = exampleAmounts[market]
    return z
      .object({
        invest: amountSchema.catch(example.invest),
        limit: amountSchema.catch(example.limit),
      })
      .catch(example)
      .parse(((saved ?? {}) as Record<string, unknown>)[market])
  }
  return { IN: parse('IN'), US: parse('US') }
}

/** What the user would invest and could lose, for the risk check. The same for every stock. */
export const useRiskStore = create<RiskStore>()(
  persist(
    (set) => ({
      amounts: exampleAmounts,
      change: (market, change) =>
        set(({ amounts }) => ({
          amounts: { ...amounts, [market]: { ...amounts[market], ...change } },
        })),
    }),
    {
      name: 'tickwise-risk',
      partialize: ({ amounts }) => ({ amounts }),
      merge: (saved, current) => ({
        ...current,
        amounts: parseRiskAmounts((saved as Partial<RiskStore> | undefined)?.amounts),
      }),
    },
  ),
)
