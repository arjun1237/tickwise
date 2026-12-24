import { create } from 'zustand'
import { persist } from 'zustand/middleware'

import { chartSetupSchema, type ChartSetup } from '@/lib/schemas/chart'

interface ChartStore {
  setup: ChartSetup
  changeSetup: (change: Partial<ChartSetup>) => void
}

/** What price charts show. The same for every stock, and kept for the next visit. */
export const useChartSetup = create<ChartStore>()(
  persist(
    (set) => ({
      setup: chartSetupSchema.parse(undefined),
      // Parsed, so indicators keep their order
      changeSetup: (change) =>
        set(({ setup }) => ({ setup: chartSetupSchema.parse({ ...setup, ...change }) })),
    }),
    {
      name: 'tickwise-chart',
      partialize: ({ setup }) => ({ setup }),
      merge: (saved, current) => ({
        ...current,
        setup: chartSetupSchema.parse((saved as Partial<ChartStore> | undefined)?.setup),
      }),
    },
  ),
)
