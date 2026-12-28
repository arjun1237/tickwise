import { formatPrice, formatRatio, formatShare } from '@/lib/format/numbers'
import { formatCandleTime, formatDate } from '@/lib/format/times'
import type { Market } from '@/lib/schemas/market-data'

import { conditionRules, type ConditionKind } from './conditions'

/** Whole percentages without decimals: `15%`, but `12.5%`. */
const percent = (ratio: number) => formatShare(ratio).replace('.0%', '%')

export function formatLimit(kind: ConditionKind, limit: number, market: Market) {
  const { unit, digits } = conditionRules[kind]
  if (unit === 'price') return formatPrice(limit, market)
  return unit === 'percent' ? percent(limit) : formatRatio(limit, digits)
}

/** A condition as a sentence that is true or not. */
export function describeCondition(kind: ConditionKind, limit: number, market: Market): string {
  const shown = formatLimit(kind, limit, market)
  switch (kind) {
    case 'priceAbove':
      return `Price stays at or above ${shown}`
    case 'priceBelow':
      return `Price stays at or below ${shown}`
    case 'trend':
      return 'Price stays above its 200-day average'
    case 'fall':
      return `Price stays within ${shown} of its highest close`
    case 'salesGrowth':
      return `Sales grow by at least ${shown} a year`
    case 'earningsGrowth':
      return `Profit per share grows by at least ${shown} a year`
    case 'returnOnEquity':
      return `ROE stays at ${shown} or more`
    case 'netMargin':
      return `Net margin stays at ${shown} or more`
    case 'debtToEquity':
      return `Debt / Equity stays at ${shown} or less`
    case 'dividend':
      return "The dividend isn't cut"
    case 'payout':
      return "The yearly payout isn't cut"
    case 'priceToEarnings':
      return `P/E ratio stays at ${shown} or less`
  }
}

/** A value of a condition in words that make sense on their own. */
export function describeValue(kind: ConditionKind, value: number | null, market: Market): string {
  if (value === null) return 'Not available'
  switch (kind) {
    case 'trend': {
      const distance = formatShare(Math.abs(value))
      return distance === '0.0%'
        ? 'At its average'
        : `${distance} ${value > 0 ? 'above' : 'below'} it`
    }
    case 'fall':
      return formatShare(value) === '0.0%' ? 'At its highest' : `${formatShare(value)} below it`
    case 'salesGrowth':
    case 'earningsGrowth':
      return `${formatShare(value)} a year`
    case 'dividend':
    case 'payout':
      if (value === 0) return 'Not cut'
      return `${value > 0 ? 'Raised' : 'Cut'} by ${formatShare(Math.abs(value))}`
    default: {
      const { unit, digits } = conditionRules[kind]
      if (unit === 'price') return formatPrice(value, market)
      return unit === 'percent' ? formatShare(value) : formatRatio(value, digits)
    }
  }
}

/** What a check at a time was: `the close on 23 Dec 2026` or `the results of 30 May 2026`. */
export function describeCheck(kind: ConditionKind, time: number, market: Market) {
  switch (conditionRules[kind].from) {
    case 'prices':
      return `the close on ${formatCandleTime(time, '1D', market)}`
    case 'accounts':
      return `the results of ${formatDate(time)}`
    // Also a day on which a payout was missing
    case 'payouts':
      return `the payouts up to ${formatDate(time)}`
  }
}

/** A limit as the user types it: 15 for 15%. */
export function limitToText(kind: ConditionKind, limit: number) {
  const shown = conditionRules[kind].unit === 'percent' ? limit * 100 : limit
  return String(Number(shown.toFixed(2)))
}

const LARGEST = { price: 1e9, percent: 1000, ratio: 1000 }

/** Reads a typed limit. Null if it isn't one that can be used. */
export function parseLimit(kind: ConditionKind, text: string): number | null {
  const digits = text.replace(/[\s,₹$%]/g, '')
  if (!/^\d+(\.\d{0,2})?$/.test(digits)) return null
  const { unit } = conditionRules[kind]
  const amount = Number(digits)
  // Only growth, margins and returns can sensibly be asked to stay above zero
  if (amount > LARGEST[unit] || (amount === 0 && (unit !== 'percent' || kind === 'fall')))
    return null
  return unit === 'percent' ? Number((amount / 100).toFixed(4)) : amount
}
