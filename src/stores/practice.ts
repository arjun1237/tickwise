import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { z } from 'zod'

import { isAvailable } from '@/lib/indicators/catalogue'
import type { Span } from '@/lib/practice/round'
import {
  chartTypeSchema,
  indicatorSchema,
  type ChartType,
  type IndicatorId,
} from '@/lib/schemas/chart'

export interface PracticeChart {
  types: Record<Span, ChartType>
  indicators: IndicatorId[]
}

interface PracticeStore extends PracticeChart {
  setType: (span: Span, type: ChartType) => void
  setIndicators: (indicators: IndicatorId[]) => void
}

/** Saved data can be old or edited by hand, so unknown values are replaced. */
export function parsePracticeChart(saved: unknown): PracticeChart {
  const { types, indicators } = (saved ?? {}) as Record<string, unknown>
  const { week, month, year } = (types ?? {}) as Record<string, unknown>
  const chosen = z.array(z.unknown()).catch([]).parse(indicators)
  return {
    types: {
      week: chartTypeSchema.catch('candles').parse(week),
      month: chartTypeSchema.catch('candles').parse(month),
      // Its hundreds of candles are too thin to see well
      year: chartTypeSchema.catch('line').parse(year),
    },
    // In the order they are listed. The practice chart has daily candles.
    indicators: indicatorSchema.options.filter(
      (id) => chosen.includes(id) && isAvailable(id, '1D'),
    ),
  }
}

/** How the chart of the Time Machine looks, kept for the next visit. */
export const usePracticeStore = create<PracticeStore>()(
  persist(
    (set) => ({
      ...parsePracticeChart(undefined),
      setType: (span, type) => set(({ types }) => ({ types: { ...types, [span]: type } })),
      setIndicators: (indicators) => set(({ types }) => parsePracticeChart({ types, indicators })),
    }),
    {
      name: 'tickwise-practice',
      partialize: ({ types, indicators }) => ({ types, indicators }),
      merge: (saved, current) => ({ ...current, ...parsePracticeChart(saved) }),
    },
  ),
)
