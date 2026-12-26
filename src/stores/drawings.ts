import { create } from 'zustand'
import { persist } from 'zustand/middleware'

import { inkSchema, type Ink, type Stroke } from '@/lib/drawing'

interface DrawingsStore {
  /** The colour of the next drawing, on every chart */
  ink: Ink
  /** What is drawn on the charts of stocks, until the page is reloaded */
  byChart: Record<string, Stroke[]>
  setInk: (ink: Ink) => void
  add: (chart: string, stroke: Stroke) => void
  replace: (chart: string, strokes: Stroke[]) => void
}

export const useDrawings = create<DrawingsStore>()(
  persist(
    (set) => ({
      ink: inkSchema.parse(undefined),
      byChart: {},
      setInk: (ink) => set({ ink }),
      add: (chart, stroke) =>
        set(({ byChart }) => ({
          byChart: { ...byChart, [chart]: [...(byChart[chart] ?? []), stroke] },
        })),
      replace: (chart, strokes) =>
        set(({ byChart }) => ({ byChart: { ...byChart, [chart]: strokes } })),
    }),
    {
      name: 'tickwise-drawing',
      partialize: ({ ink }) => ({ ink }),
      merge: (saved, current) => ({
        ...current,
        ink: inkSchema.parse((saved as { ink?: unknown } | undefined)?.ink),
      }),
    },
  ),
)

const none: Stroke[] = []

export const drawingsOn = (chart: string) => (state: DrawingsStore) => state.byChart[chart] ?? none
