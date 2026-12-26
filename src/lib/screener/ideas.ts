import type { Filter } from './filters'

/** Screens to start from. Their limits are common rules of thumb and not advice. */
export const screenIdeas = {
  steady: [
    { kind: 'returnOnEquity', min: 0.15 },
    { kind: 'debtToEquity', max: 1 },
    { kind: 'profitRises', min: 7 },
  ],
  cheaper: [
    { kind: 'sectorPremium', max: -0.1 },
    { kind: 'returnOnEquity', min: 0.1 },
  ],
  growing: [
    { kind: 'earningsGrowth', min: 0.15 },
    { kind: 'returnOnEquity', min: 0.15 },
  ],
  dividends: [
    { kind: 'dividendYield', min: 0.0125 },
    { kind: 'profitRises', min: 6 },
  ],
  rising: [
    { kind: 'average200', min: 0 },
    { kind: 'average50', min: 0 },
    { kind: 'belowHigh', max: 0.1 },
  ],
  dip: [
    { kind: 'average200', min: 0 },
    { kind: 'rsi', max: 45 },
  ],
} as const satisfies Record<string, Filter[]>
export type ScreenIdeaId = keyof typeof screenIdeas
export const screenIdeaIds = Object.keys(screenIdeas) as ScreenIdeaId[]
