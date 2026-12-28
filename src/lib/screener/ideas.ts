import type { Screen, ScreenedType } from './filters'

/** Screens to start from. Their limits are common rules of thumb and not advice. */
export const screenIdeas = {
  steady: {
    type: 'stock',
    groups: [],
    filters: [
      { kind: 'returnOnEquity', min: 0.15 },
      { kind: 'debtToEquity', max: 1 },
      { kind: 'profitRises', min: 7 },
    ],
  },
  cheaper: {
    type: 'stock',
    groups: [],
    filters: [
      { kind: 'sectorPremium', max: -0.1 },
      { kind: 'returnOnEquity', min: 0.1 },
    ],
  },
  growing: {
    type: 'stock',
    groups: [],
    filters: [
      { kind: 'earningsGrowth', min: 0.15 },
      { kind: 'returnOnEquity', min: 0.15 },
    ],
  },
  dividends: {
    type: 'stock',
    groups: [],
    filters: [
      { kind: 'dividendYield', min: 0.0125 },
      { kind: 'profitRises', min: 6 },
    ],
  },
  rising: {
    type: 'stock',
    groups: [],
    filters: [
      { kind: 'average200', min: 0 },
      { kind: 'average50', min: 0 },
      { kind: 'belowHigh', max: 0.1 },
    ],
  },
  dip: {
    type: 'stock',
    groups: [],
    filters: [
      { kind: 'average200', min: 0 },
      { kind: 'rsi', max: 45 },
    ],
  },
  lowFee: { type: 'etf', groups: [], filters: [{ kind: 'yearlyFee', max: 0.001 }] },
  widelySpread: {
    type: 'etf',
    groups: ['manySectors'],
    filters: [{ kind: 'companyCount', min: 50 }],
  },
  gold: { type: 'etf', groups: ['gold'], filters: [] },
  risingFunds: {
    type: 'etf',
    groups: [],
    filters: [
      { kind: 'average200', min: 0 },
      { kind: 'belowHigh', max: 0.1 },
    ],
  },
  earnedPayouts: {
    type: 'trust',
    groups: [],
    filters: [{ kind: 'earnedYield', min: 0.04 }],
  },
  littleOwnMoney: {
    type: 'trust',
    groups: [],
    filters: [{ kind: 'ownMoney', max: 0.25 }],
  },
  shopping: { type: 'trust', groups: ['malls', 'shops'], filters: [] },
  risingTrusts: {
    type: 'trust',
    groups: [],
    filters: [
      { kind: 'average200', min: 0 },
      { kind: 'belowHigh', max: 0.1 },
    ],
  },
} as const satisfies Record<string, ReadonlyScreen>
export type ScreenIdeaId = keyof typeof screenIdeas

interface ReadonlyScreen {
  type: ScreenedType
  groups: readonly Screen['groups'][number][]
  filters: readonly Screen['filters'][number][]
}

export const ideaOf = (id: ScreenIdeaId): Screen => {
  const { type, groups, filters }: ReadonlyScreen = screenIdeas[id]
  return { type, groups: [...groups], filters: [...filters] }
}

export const ideasFor = (type: ScreenedType) =>
  (Object.keys(screenIdeas) as ScreenIdeaId[]).filter((id) => screenIdeas[id].type === type)
