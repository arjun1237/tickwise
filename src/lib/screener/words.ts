import {
  formatAmount,
  formatExactCount,
  formatFee,
  formatGrowth,
  formatPercent,
  formatRatio,
  formatShare,
} from '@/lib/format/numbers'
import { holdingWords } from '@/lib/market/instruments'
import type { EtfHolding, Market, TrustHolding } from '@/lib/schemas/market-data'

import {
  filterRules,
  moneyUnits,
  type Filter,
  type FilterKind,
  type Group,
  type Screen,
} from './filters'

export const filterNames: Record<FilterKind, string> = {
  marketCap: 'Market cap',
  priceToEarnings: 'P/E ratio',
  sectorPremium: 'P/E against its sector',
  returnOnEquity: 'ROE',
  debtToEquity: 'Debt / Equity',
  earningsGrowth: 'EPS growth',
  profitRises: 'Years profit rose',
  dividendYield: 'Dividend yield',
  yearlyFee: 'Yearly fee',
  companyCount: 'Companies inside',
  largestWeight: 'Largest company',
  payoutYield: 'Payout yield',
  earnedYield: 'Yield without own money',
  ownMoney: 'Own money in payouts',
  today: 'Today',
  month: 'Past month',
  year: 'Past year',
  belowHigh: 'Below 52-week high',
  aboveLow: 'Above 52-week low',
  average50: 'From 50-day average',
  average200: 'From 200-day average',
  rsi: 'RSI',
  macd: 'MACD',
}

const holdingNames: Record<EtfHolding | TrustHolding, string> = {
  ...holdingWords,
  manySectors: 'Many sectors',
  oneSector: 'One sector',
  gold: 'Gold',
}

export const groupName = (group: Group) =>
  group in holdingNames ? holdingNames[group as keyof typeof holdingNames] : group

/** Why a figure can be missing. */
export const missingReasons: Partial<Record<FilterKind, string>> = {
  priceToEarnings: 'the company made a loss',
  sectorPremium: 'it made a loss, or its sector has fewer than three companies with a P/E',
  returnOnEquity: 'the company owes more than it owns',
  debtToEquity: 'it is a financial company, or owes more than it owns',
  earningsGrowth: 'it made a loss now or three years ago',
  companyCount: 'it holds something other than companies',
  largestWeight: 'it holds something other than companies',
  payoutYield: 'it has paid for less than a year, or a payout is missing',
  earnedYield:
    'it has paid for less than a year, a payout is missing, or it hasn’t said yet what they were made of',
  ownMoney: 'it hasn’t said yet what its payouts were made of, or paid nothing in the past year',
  month: 'its history is too short',
  year: 'its history is too short',
  average50: 'its history is too short',
  average200: 'its history is too short',
  rsi: 'its history is too short',
  macd: 'its history is too short',
}

/** A figure of a stock, an ETF or a trust: `24.6`, `+11.2%` or `₹18,94,321 Cr`. */
export function formatValue(kind: FilterKind, value: number, market: Market): string {
  const { unit, digits, isSigned } = filterRules[kind]
  switch (unit) {
    case 'money':
      return formatAmount(value, market)
    case 'side':
      return value < 0 ? 'Below its signal' : 'Above its signal'
    case 'count':
      if (kind === 'companyCount') return formatExactCount(value, market)
      return `${value} ${value === 1 ? 'year' : 'years'}`
    case 'ratio':
      return formatRatio(value, digits === 2 ? 2 : 1)
    case 'percent':
      if (digits === 4) return formatFee(value)
      if (digits === 2) return formatPercent(value)
      return isSigned && kind !== 'returnOnEquity' ? formatGrowth(value) : formatShare(value)
  }
}

/** A limit without decimals it doesn't have: `15%`, but `12.5%`. */
const formatLimit = (kind: FilterKind, limit: number, market: Market) =>
  formatValue(kind, limit, market).replace(/\.0+(?=%|$)/, '')

/** `at least 15%`, `at most 20` or `from 30 to 50`. */
export function describeLimits({ kind, min, max }: Filter, market: Market): string {
  const [low, high] = [min, max].map((limit) =>
    limit === undefined ? null : formatLimit(kind, limit, market),
  )
  if (filterRules[kind].unit === 'side')
    return min === undefined ? 'below its signal' : 'above its signal'
  if (low && high) return `from ${low} to ${high}`
  if (low) return `at least ${low}`
  return high ? `at most ${high}` : 'any'
}

/** A whole screen in one line. */
export const describeScreen = ({ groups, filters }: Screen, market: Market) =>
  [
    ...(groups.length > 0 ? [groups.map(groupName).join(' or ')] : []),
    ...filters.map((filter) => `${filterNames[filter.kind]} ${describeLimits(filter, market)}`),
  ].join(', ')

/** How much of the unit that is typed one of the value is */
const scaleOf = (kind: FilterKind, market: Market) => {
  const { unit } = filterRules[kind]
  if (unit === 'percent') return 0.01
  return unit === 'money' ? moneyUnits[market].size : 1
}

/** A limit as the user types it: 15 for 15%. */
export const limitToText = (kind: FilterKind, limit: number, market: Market) =>
  String(Number((limit / scaleOf(kind, market)).toFixed(2)))

const LARGEST = 1e9

/** Reads a typed limit. Null if it can't be used, and undefined for an empty box. */
export function parseLimit(
  kind: FilterKind,
  text: string,
  market: Market,
): number | null | undefined {
  const typed = text.replace(/[\s,₹$%+]/g, '').replace('−', '-')
  if (typed === '') return undefined
  if (!/^-?(\d+(\.\d{0,2})?|\.\d{1,2})$/.test(typed)) return null
  const amount = Number(typed)
  if (Math.abs(amount) > LARGEST || (amount < 0 && !filterRules[kind].isSigned)) return null
  return Number((amount * scaleOf(kind, market)).toFixed(4)) || 0
}
