import { sma } from '@/lib/indicators/trend'
import { latestSession } from '@/lib/market/sessions'
import type { FinancialYear } from '@/lib/schemas/fundamentals'
import type { Candle, Market } from '@/lib/schemas/market-data'
import {
  debtToEquity,
  earningsGrowth,
  growth,
  netMargin,
  returnOnEquity,
} from '@/lib/valuation/ratios'

/** In the order they are listed. A thesis has each of them once at most. */
export const conditionKinds = [
  'priceAbove',
  'priceBelow',
  'trend',
  'fall',
  'salesGrowth',
  'earningsGrowth',
  'returnOnEquity',
  'netMargin',
  'debtToEquity',
  'dividend',
  'priceToEarnings',
] as const
export type ConditionKind = (typeof conditionKinds)[number]

interface Rule {
  /** Checked at every close, or with the yearly accounts */
  from: 'prices' | 'accounts'
  /** Whether the limit is the lowest or the highest value that is still fine */
  side: 'min' | 'max'
  unit: 'price' | 'percent' | 'ratio'
  /** Decimals of the value as it is shown. The check rounds the same way. */
  digits: 1 | 2
  /** Conditions without a limit to choose compare with this one. */
  fixed?: number
}

export const conditionRules: Record<ConditionKind, Rule> = {
  priceAbove: { from: 'prices', side: 'min', unit: 'price', digits: 2 },
  priceBelow: { from: 'prices', side: 'max', unit: 'price', digits: 2 },
  trend: { from: 'prices', side: 'min', unit: 'percent', digits: 1, fixed: 0 },
  fall: { from: 'prices', side: 'max', unit: 'percent', digits: 1 },
  salesGrowth: { from: 'accounts', side: 'min', unit: 'percent', digits: 1 },
  earningsGrowth: { from: 'accounts', side: 'min', unit: 'percent', digits: 1 },
  returnOnEquity: { from: 'accounts', side: 'min', unit: 'percent', digits: 1 },
  netMargin: { from: 'accounts', side: 'min', unit: 'percent', digits: 1 },
  debtToEquity: { from: 'accounts', side: 'max', unit: 'ratio', digits: 2 },
  dividend: { from: 'accounts', side: 'min', unit: 'percent', digits: 1, fixed: 0 },
  priceToEarnings: { from: 'prices', side: 'max', unit: 'ratio', digits: 1 },
}

/** What the user expects to stay true about a stock or an ETF. */
export interface Condition {
  kind: ConditionKind
  /** Percentages are ratios: 0.15 for 15%. */
  limit: number
  /** When it was added or its limit last changed. Checked from then on. */
  since: number
  /** The break that the user has already looked at, by its time */
  seen?: number
}

/** What conditions are checked against. */
export interface Facts {
  market: Market
  /** Finished trading days, oldest first */
  candles: Candle[]
  /** Published years, oldest first. None for an ETF. */
  years: FinancialYear[]
}

interface Point {
  /** Start of the trading day, or of the day the accounts came out */
  time: number
  /** Null if it can't be worked out, such as a P/E without a profit */
  value: number | null
  /** Null if that says nothing about the condition */
  holds: boolean | null
}

/** `fails` is for values that are missing because the company is doing badly. */
type Value = number | null | 'fails'

const TREND_DAYS = 200

function round(value: number, { unit, digits }: Rule) {
  const scale = 10 ** (unit === 'percent' ? digits + 2 : digits)
  return Math.round(value * scale) / scale
}

/** Compares the numbers as they are shown, so 14.96% passes a limit of 15%. */
function isWithin(value: number, limit: number, rule: Rule) {
  const shown = round(value, rule)
  const allowed = round(limit, rule)
  return rule.side === 'min' ? shown >= allowed : shown <= allowed
}

const pointAt = (time: number, value: Value, limit: number, rule: Rule): Point =>
  typeof value === 'number'
    ? { time, value, holds: isWithin(value, limit, rule) }
    : { time, value: null, holds: value === 'fails' ? false : null }

function accountsValue(kind: ConditionKind, years: FinancialYear[]): Value {
  const latest = years.at(-1)!
  const previous = years.at(-2)
  switch (kind) {
    case 'salesGrowth':
      return growth(latest.revenue, previous?.revenue)
    case 'earningsGrowth':
      return latest.earningsPerShare > 0 ? earningsGrowth(years) : 'fails'
    case 'returnOnEquity':
      return returnOnEquity(latest) ?? 'fails'
    case 'netMargin':
      return netMargin(latest)
    case 'debtToEquity':
      return latest.debt === null ? null : (debtToEquity(latest) ?? 'fails')
    case 'dividend':
      if (!previous) return null
      // Starting to pay isn't a cut
      if (previous.dividendPerShare === 0) return latest.dividendPerShare === 0 ? null : 0
      return latest.dividendPerShare / previous.dividendPerShare - 1
    default:
      return null
  }
}

const publishedAt = ({ publishedOn }: FinancialYear) => Date.parse(publishedOn)

/** The last item from before `since`, as the state to start from. The first one without any. */
const startIndex = (lastBefore: number) => Math.max(0, lastBefore)

/** The place of the last close that was already known at a time. */
function lastClose(candles: Candle[], at: number, market: Market) {
  const day = candles.findLastIndex(({ time }) => time <= at)
  // Its close can still have been to come
  return day >= 0 && latestSession(candles[day]!.time, market).close > at ? day - 1 : day
}

function pricePoints(
  kind: ConditionKind,
  limit: number,
  { candles, years, market }: Facts,
  since: number,
  startedAt: number,
): Point[] {
  const rule = conditionRules[kind]
  const start = startIndex(lastClose(candles, since, market))
  const average = kind === 'trend' ? sma(candles, TREND_DAYS) : []
  // The highest close counts from the thesis, so a new limit doesn't forget it
  let highest =
    kind === 'fall'
      ? Math.max(
          0,
          ...candles
            .slice(startIndex(lastClose(candles, startedAt, market)), start)
            .map(({ close }) => close),
        )
      : 0
  const valueOf = ({ time, close }: Candle, i: number): Value => {
    if (kind === 'trend') {
      const line = average[i] ?? null
      return line === null ? null : close / line - 1
    }
    if (kind === 'fall') {
      highest = Math.max(highest, close)
      return 1 - close / highest
    }
    if (kind === 'priceToEarnings') {
      // With the profit that was known on that day
      const year = years.findLast((item) => publishedAt(item) <= time)
      if (!year) return null
      return year.earningsPerShare > 0 ? close / year.earningsPerShare : 'fails'
    }
    return close
  }
  return candles
    .slice(start)
    .map((candle, i) => pointAt(candle.time, valueOf(candle, start + i), limit, rule))
}

function accountsPoints(kind: ConditionKind, limit: number, years: FinancialYear[], since: number) {
  const start = startIndex(years.findLastIndex((year) => publishedAt(year) <= since))
  return years
    .slice(start)
    .map((year, i) =>
      pointAt(
        publishedAt(year),
        accountsValue(kind, years.slice(0, start + i + 1)),
        limit,
        conditionRules[kind],
      ),
    )
}

/** Every check since a time, starting with how things stood then. */
const pointsOf = (
  kind: ConditionKind,
  limit: number,
  facts: Facts,
  since: number,
  startedAt = since,
) =>
  conditionRules[kind].from === 'prices'
    ? pricePoints(kind, limit, facts, since, startedAt)
    : accountsPoints(kind, limit, facts.years, since)

/** Closer to the limit than this counts as near: in points for percentages, else as a share. */
const NEAR = { percent: 0.01, ratio: 0.03, price: 0.03 }

function isNear(value: number, { kind, limit }: Pick<Condition, 'kind' | 'limit'>) {
  // A dividend is cut or it isn't
  if (kind === 'dividend') return false
  const { unit } = conditionRules[kind]
  const gap = Math.abs(value - limit)
  return gap <= NEAR[unit] * (unit === 'percent' ? 1 : limit)
}

export interface Judgement {
  /**
   * `waiting` was never true since it was added, so it can't break. `unknown` can't be worked
   * out at the moment.
   */
  status: 'holds' | 'near' | 'broken' | 'waiting' | 'unknown'
  /** The latest value, or null if there is none */
  value: number | null
  /** The value when the condition was added */
  first: number | null
  /** When it broke, if it is broken */
  brokeAt: number | null
  /** The last break that is over, if there was one */
  recovered: { from: number; to: number } | null
}

/**
 * Whether a condition still holds. Looks at every close or yearly result since it was added,
 * so a break is found with its date even if nobody was looking.
 */
export function judge(condition: Condition, facts: Facts, startedAt: number): Judgement {
  const { kind, limit, since } = condition
  const points = pointsOf(kind, limit, facts, since, startedAt)
  const last = points.at(-1)
  const known = points.filter(({ holds }) => holds !== null)
  const value = last?.value ?? null
  const result = { value, first: points[0]?.value ?? null, brokeAt: null, recovered: null }
  if (!last || last.holds === null) return { ...result, status: 'unknown' }

  const firstHeld = known.findIndex(({ holds }) => holds)
  if (firstHeld < 0) return { ...result, status: 'waiting' }
  const lastHeld = known.findLastIndex(({ holds }) => holds)
  const isBroken = lastHeld < known.length - 1

  // The last break before the current state, if any
  const end = known.findLastIndex(({ holds }, i) => holds && i > firstHeld && !known[i - 1]!.holds)
  const recovered =
    end < 0
      ? null
      : {
          from: known[known.findLastIndex(({ holds }, i) => holds && i < end) + 1]!.time,
          to: known[end]!.time,
        }
  if (isBroken) {
    return { ...result, status: 'broken', brokeAt: known[lastHeld + 1]!.time, recovered }
  }
  return {
    ...result,
    status: value !== null && isNear(value, condition) ? 'near' : 'holds',
    recovered,
  }
}

/**
 * Whether the live price would change the result if the day closed here. Null if not, or if the
 * market hasn't opened since the last finished day.
 */
export function judgeToday(
  condition: Condition,
  facts: Facts,
  startedAt: number,
  { price, time }: { price: number; time: number },
): 'breaks' | 'returns' | null {
  const last = facts.candles.at(-1)
  if (!last || conditionRules[condition.kind].from === 'accounts') return null
  const { open } = latestSession(time, facts.market)
  if (open <= last.time) return null
  const today = { time: open, open: price, high: price, low: price, close: price, volume: 0 }
  const now = judge(condition, facts, startedAt).status
  const then = judge(condition, { ...facts, candles: [...facts.candles, today] }, startedAt).status
  const held = now === 'holds' || now === 'near'
  const holds = then === 'holds' || then === 'near'
  if (held && then === 'broken') return 'breaks'
  return !held && now !== 'unknown' && holds ? 'returns' : null
}

export const isNewBreak = ({ seen }: Condition, { status, brokeAt }: Judgement) =>
  status === 'broken' && seen !== brokeAt

const RECORD_DAYS = 250
const RECORD_YEARS = 10

/** How often a condition was true before, to tell whether its limit is too strict. */
export function pastRecord(kind: ConditionKind, limit: number, facts: Facts) {
  const isDaily = conditionRules[kind].from === 'prices'
  const start = isDaily ? (facts.candles.at(-RECORD_DAYS) ?? facts.candles[0])?.time : 0
  if (start === undefined) return null
  // Just after the close before, so that the first day counts too
  const known = pointsOf(kind, limit, facts, start)
    .slice(isDaily ? -RECORD_DAYS : -RECORD_YEARS)
    .filter(({ holds }) => holds !== null)
  if (known.length === 0) return null
  return {
    held: known.filter(({ holds }) => holds).length,
    checks: known.length,
    unit: isDaily ? ('days' as const) : ('years' as const),
  }
}

/** The value now, and whether the condition would hold, before a thesis is saved. */
export function preview(kind: ConditionKind, limit: number, facts: Facts, startedAt: number) {
  const { value, holds } = pointsOf(kind, limit, facts, Infinity, startedAt).at(-1) ?? {
    value: null,
    holds: null,
  }
  return { value, holds }
}
