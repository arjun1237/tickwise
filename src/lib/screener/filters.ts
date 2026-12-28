import { formatPrice } from '@/lib/format/numbers'
import {
  etfHoldingSchema,
  sectorSchema,
  trustHoldingSchema,
  type EtfHolding,
  type Instrument,
  type Market,
  type Sector,
  type TrustHolding,
} from '@/lib/schemas/market-data'

/** The types that can be filtered, always one at a time. */
export const screenedTypes = ['stock', 'etf', 'trust'] as const
export type ScreenedType = (typeof screenedTypes)[number]
export type ScreenedInstrument = Extract<Instrument, { type: ScreenedType }>

/** In the order they are offered. A screen has each of them once at most. */
export const filterKinds = [
  'marketCap',
  'priceToEarnings',
  'sectorPremium',
  'returnOnEquity',
  'debtToEquity',
  'earningsGrowth',
  'profitRises',
  'dividendYield',
  'yearlyFee',
  'companyCount',
  'largestWeight',
  'payoutYield',
  'earnedYield',
  'ownMoney',
  'today',
  'month',
  'year',
  'belowHigh',
  'aboveLow',
  'average50',
  'average200',
  'rsi',
  'macd',
] as const
export type FilterKind = (typeof filterKinds)[number]

interface Rule {
  /** What the figure is about: a company, a fund, the payouts of a trust, or the price, which all have */
  group: 'company' | 'fund' | 'payout' | 'price'
  /** `side` has no size: the figure is above or below something. */
  unit: 'money' | 'percent' | 'ratio' | 'count' | 'side'
  /** Decimals of the value as it is shown. The check rounds the same way. */
  digits: 0 | 1 | 2 | 4
  /** Whether it can be below zero */
  isSigned?: boolean
  /** The limit filled in when the filter is added. Money depends on the market instead. */
  start: Limits
}

/** Either can be missing, for a figure without a lowest or highest limit. */
export interface Limits {
  min?: number
  max?: number
}

export const filterRules: Record<FilterKind, Rule> = {
  marketCap: { group: 'company', unit: 'money', digits: 0, start: {} },
  priceToEarnings: { group: 'company', unit: 'ratio', digits: 1, start: { max: 25 } },
  sectorPremium: {
    group: 'company',
    unit: 'percent',
    digits: 1,
    isSigned: true,
    start: { max: 0 },
  },
  returnOnEquity: {
    group: 'company',
    unit: 'percent',
    digits: 1,
    isSigned: true,
    start: { min: 0.15 },
  },
  debtToEquity: { group: 'company', unit: 'ratio', digits: 2, start: { max: 1 } },
  earningsGrowth: {
    group: 'company',
    unit: 'percent',
    digits: 1,
    isSigned: true,
    start: { min: 0.1 },
  },
  profitRises: { group: 'company', unit: 'count', digits: 0, start: { min: 7 } },
  dividendYield: { group: 'company', unit: 'percent', digits: 1, start: { min: 0.01 } },
  // Fees are shown in full, such as 0.0945%
  yearlyFee: { group: 'fund', unit: 'percent', digits: 4, start: { max: 0.002 } },
  companyCount: { group: 'fund', unit: 'count', digits: 0, start: { min: 50 } },
  largestWeight: { group: 'fund', unit: 'percent', digits: 1, start: { max: 0.15 } },
  payoutYield: { group: 'payout', unit: 'percent', digits: 1, start: { min: 0.05 } },
  earnedYield: { group: 'payout', unit: 'percent', digits: 1, start: { min: 0.04 } },
  ownMoney: { group: 'payout', unit: 'percent', digits: 1, start: { max: 0.25 } },
  today: { group: 'price', unit: 'percent', digits: 2, isSigned: true, start: { min: 0 } },
  month: { group: 'price', unit: 'percent', digits: 1, isSigned: true, start: { min: 0 } },
  year: { group: 'price', unit: 'percent', digits: 1, isSigned: true, start: { min: 0 } },
  belowHigh: { group: 'price', unit: 'percent', digits: 1, start: { max: 0.1 } },
  aboveLow: { group: 'price', unit: 'percent', digits: 1, start: { max: 0.1 } },
  average50: { group: 'price', unit: 'percent', digits: 1, isSigned: true, start: { min: 0 } },
  average200: { group: 'price', unit: 'percent', digits: 1, isSigned: true, start: { min: 0 } },
  rsi: { group: 'price', unit: 'ratio', digits: 1, start: { max: 40 } },
  macd: { group: 'price', unit: 'side', digits: 0, isSigned: true, start: { min: 0 } },
}

/** Those about one thing, and those about the price */
const kindsAbout = (about: Rule['group']) =>
  filterKinds.filter((kind) => [about, 'price'].includes(filterRules[kind].group))

/** The filters that each type has. */
export const kindsOf: Record<ScreenedType, FilterKind[]> = {
  stock: kindsAbout('company'),
  etf: kindsAbout('fund'),
  trust: kindsAbout('payout'),
}

/**
 * The figures that are always shown. The first one sorts the list at first. A payout yield misleads
 * without the part that is the investor's own money.
 */
export const mainKinds: Record<ScreenedType, [FilterKind, ...FilterKind[]]> = {
  stock: ['marketCap'],
  etf: ['yearlyFee'],
  trust: ['payoutYield', 'ownMoney'],
}

/** Company sizes are typed in the unit that each market uses. */
export const moneyUnits: Record<Market, { size: number; name: string; symbol: string }> = {
  IN: { size: 1e7, name: 'crore', symbol: formatPrice(0, 'IN')[0]! },
  US: { size: 1e9, name: 'billion', symbol: formatPrice(0, 'US')[0]! },
}

export interface Filter extends Limits {
  kind: FilterKind
}

/** The sector of a stock, what an ETF holds, or what a trust owns */
export type Group = Sector | EtfHolding | TrustHolding

export const groupsOf: Record<ScreenedType, readonly Group[]> = {
  stock: sectorSchema.options,
  etf: etfHoldingSchema.options,
  trust: trustHoldingSchema.options,
}

/** What the user is looking for. A stock, an ETF or a trust has to pass everything. */
export interface Screen {
  type: ScreenedType
  /** Any of these. Empty for all. */
  groups: Group[]
  filters: Filter[]
}

/** How screens were saved while there were only stocks */
export type OldScreen = { sectors: Sector[]; filters: Filter[] }

export const readScreen = (saved: Screen | OldScreen): Screen =>
  'sectors' in saved ? { type: 'stock', groups: saved.sectors, filters: saved.filters } : saved

export const emptyScreen = (type: ScreenedType): Screen => ({ type, groups: [], filters: [] })

export const isEmptyScreen = ({ groups, filters }: Screen) =>
  groups.length === 0 && filters.length === 0

/** The figures that a type has. Null where one can't be worked out. */
export type Values = Partial<Record<FilterKind, number | null>>

/** A stock, an ETF or a trust with every figure that can be filtered. */
export interface Measured {
  instrument: ScreenedInstrument
  /** Null for an ETF or a trust with something else */
  group: Group | null
  /** A few words below the name: its sector, what it follows or what it owns */
  about: string
  price: number
  values: Values
}

export const valueOf = ({ values }: Measured, kind: FilterKind) => values[kind] ?? null

/** The value as it is shown, so that 14.96% passes a limit of 15%. */
export function roundValue(kind: FilterKind, value: number) {
  const { unit, digits } = filterRules[kind]
  if (unit === 'money' || unit === 'side') return value
  const scale = 10 ** (unit === 'percent' ? digits + 2 : digits)
  return Math.round(value * scale) / scale
}

/** How far a value is outside the limits. Zero inside them. */
function distance({ kind, min, max }: Filter, value: number) {
  const shown = roundValue(kind, value)
  if (min !== undefined && shown < min) return min - shown
  // Exactly on the line is neither side of it, so it counts for "above" only
  if (filterRules[kind].unit === 'side' && max !== undefined) return shown < max ? 0 : 1
  return max !== undefined && shown > max ? shown - max : 0
}

/** A filter without limits lets everything through, even a missing figure. */
export const isOpen = ({ min, max }: Limits) => min === undefined && max === undefined

export function passes(filter: Filter, measured: Measured) {
  if (isOpen(filter)) return true
  const value = valueOf(measured, filter.kind)
  return value !== null && distance(filter, value) === 0
}

const inGroups = (groups: Group[], { group }: Measured) =>
  groups.length === 0 || (group !== null && groups.includes(group))

export const matches = ({ groups, filters }: Screen, measured: Measured) =>
  inGroups(groups, measured) && filters.every((filter) => passes(filter, measured))

export interface FilterEffect {
  /** How many of the market pass this filter, whatever the others say */
  passing: number
  /** How many would match the screen without it */
  without: number
  /** Those that pass everything else and lack the figure, so nobody knows */
  missing: ScreenedInstrument[]
}

export interface NearMiss {
  measured: Measured
  filter: Filter
  value: number
}

export interface ScreenResult {
  matches: Measured[]
  /** One for each filter, in the same order */
  effects: FilterEffect[]
  /** How many would match in all groups */
  withoutGroups: number
  /** Those that fail a single filter and only just, the closest first */
  nearMisses: NearMiss[]
}

/** With a single filter, whoever is next in line is easy to see by moving the limit. */
const FEWEST_FOR_NEAR = 2
/** At most this part of the usual spread away from the limit counts as only just. */
const NEAR = 0.15

/** Finds what passes everything, and what each filter does to the result. */
export function runScreen(screen: Screen, market: Measured[]): ScreenResult {
  const { groups, filters } = screen
  const inGroup = market.filter((measured) => inGroups(groups, measured))
  /** Those that pass all filters but one */
  const passingOthers = filters.map((filter) =>
    inGroup.filter((measured) =>
      filters.every((other) => other === filter || passes(other, measured)),
    ),
  )
  const effects = filters.map((filter, i) => ({
    passing: market.filter((measured) => passes(filter, measured)).length,
    without: passingOthers[i]!.length,
    missing: isOpen(filter)
      ? []
      : passingOthers[i]!.filter((measured) => valueOf(measured, filter.kind) === null).map(
          ({ instrument }) => instrument,
        ),
  }))
  const nearMisses =
    filters.filter((filter) => !isOpen(filter)).length < FEWEST_FOR_NEAR
      ? []
      : filters.flatMap((filter, i) => {
          // Above or below a line has no "only just"
          if (filterRules[filter.kind].unit === 'side') return []
          const spread = spreadOf(filter.kind, market)
          return passingOthers[i]!.flatMap((measured) => {
            const value = valueOf(measured, filter.kind)
            if (value === null || spread === null) return []
            const gap = distance(filter, value) / (spread.upper - spread.lower)
            return gap > 0 && gap <= NEAR ? [{ measured, filter, value, gap }] : []
          })
        })
  return {
    matches: inGroup.filter((measured) => filters.every((filter) => passes(filter, measured))),
    effects,
    withoutGroups: market.filter((measured) => filters.every((filter) => passes(filter, measured)))
      .length,
    nearMisses: nearMisses
      .toSorted((a, b) => a.gap - b.gap)
      .map(({ measured, filter, value }) => ({ measured, filter, value })),
  }
}

/** The filter whose removal adds the most matches. Null if none adds any on its own. */
export function tightest({ matches: found, effects }: ScreenResult) {
  const most = Math.max(...effects.map(({ without }) => without))
  if (effects.length === 0 || most <= found.length) return null
  return { index: effects.findIndex(({ without }) => without === most), without: most }
}

/** What is usual in a market. The middle half lies between `lower` and `upper`. */
export function spreadOf(kind: FilterKind, market: Measured[]) {
  const known = market
    .map((measured) => valueOf(measured, kind))
    .filter((value) => value !== null)
    .sort((a, b) => a - b)
  if (known.length === 0) return null
  const at = (share: number) => {
    const place = share * (known.length - 1)
    const before = known[Math.floor(place)]!
    return before + (known[Math.ceil(place)]! - before) * (place % 1)
  }
  return { lowest: at(0), lower: at(0.25), middle: at(0.5), upper: at(0.75), highest: at(1) }
}

export type SortKey = 'name' | FilterKind

/** Sorts by a figure. Those without it stay at the end, whichever way round. */
export function sortMeasured(list: Measured[], key: SortKey, isDescending: boolean) {
  const way = isDescending ? -1 : 1
  return list.toSorted((a, b) => {
    if (key === 'name') return way * a.instrument.name.localeCompare(b.instrument.name)
    const [one, other] = [valueOf(a, key), valueOf(b, key)]
    if (one === null || other === null) return Number(one === null) - Number(other === null)
    return way * (one - other)
  })
}

/** What joined and left a screen, by symbol. */
export function changesSince(before: string[], now: string[]) {
  return {
    joined: now.filter((symbol) => !before.includes(symbol)),
    left: before.filter((symbol) => !now.includes(symbol)),
  }
}
