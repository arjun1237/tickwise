import { create } from 'zustand'
import { persist } from 'zustand/middleware'

import {
  chartSetupSchema,
  defaultSetups,
  parseHorizons,
  type ChartSetup,
  type Horizon,
  type Horizons,
} from '@/lib/schemas/chart'

interface ChartStore extends Horizons {
  /** Whether the chart marks unusual days and what came out. The same for every horizon. */
  showEvents: boolean
  toggleEvents: () => void
  setHorizon: (horizon: Horizon) => void
  /** Changes the chart of the current horizon only. */
  changeSetup: (change: Partial<ChartSetup>) => void
  /** Puts the chart of the current horizon back to its defaults. */
  resetSetup: () => void
}

/**
 * The chosen horizon and what price charts show for each one. The same for every stock, and
 * kept for the next visit.
 */
export const useChartStore = create<ChartStore>()(
  persist(
    (set) => ({
      ...parseHorizons(undefined),
      showEvents: true,
      toggleEvents: () => set(({ showEvents }) => ({ showEvents: !showEvents })),
      setHorizon: (horizon) => set({ horizon }),
      // Parsed, so indicators keep their order
      changeSetup: (change) =>
        set(({ horizon, setups }) => ({
          setups: {
            ...setups,
            [horizon]: chartSetupSchema.parse({ ...setups[horizon], ...change }),
          },
        })),
      resetSetup: () =>
        set(({ horizon, setups }) => ({
          setups: { ...setups, [horizon]: defaultSetups[horizon] },
        })),
    }),
    {
      name: 'tickwise-chart',
      partialize: ({ horizon, setups, showEvents }) => ({ horizon, setups, showEvents }),
      merge: (saved, current) => ({
        ...current,
        ...parseHorizons(saved),
        showEvents: (saved as Partial<ChartStore> | undefined)?.showEvents !== false,
      }),
    },
  ),
)

/** What the chart shows for the current horizon. */
export const currentSetup = ({ horizon, setups }: Horizons) => setups[horizon]
