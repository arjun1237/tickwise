import type { Market, PayoutKind, TrustFacts, TrustPayout } from '@/lib/schemas/market-data'

const DAY = 86_400_000
/** Longer than a year, as the days of a payout move a little from year to year */
const ONE_YEAR = 400

/** In the order they are shown: what was earned first, the investor's own money last. */
export const payoutKinds: PayoutKind[] = [
  'income',
  'dividend',
  'interest',
  'capitalGain',
  'other',
  'ownMoney',
]

const sum = (amounts: number[]) => amounts.reduce((total, amount) => total + amount, 0)

/** The payouts of the last twelve months, on a `YYYY-MM-DD` date. Expects them oldest first. */
export function lastYearOf(payouts: TrustPayout[], perYear: number, today: string) {
  const from = dayAfter(today, -ONE_YEAR)
  const latest = payouts.filter(({ exDate }) => exDate > from && exDate <= today).slice(-perYear)
  return {
    count: latest.length,
    total: sum(latest.map(({ amount }) => amount)),
    /** False for a trust that started within the year, or stopped paying */
    isFull: latest.length === perYear,
  }
}

const dayAfter = (date: string, days: number) =>
  new Date(Date.parse(date) + days * DAY).toISOString().slice(0, 10)

/**
 * How the payouts of the last twelve months compare with those of the twelve before, on a date.
 * Null for a trust that hasn't paid for two years yet.
 */
export function payoutChange(payouts: TrustPayout[], perYear: number, date: string) {
  const known = payouts.filter(({ exDate }) => exDate <= date)
  const { count, total } = lastYearOf(known, perYear, date)
  const before = known.slice(0, known.length - count).slice(-perYear)
  if (before.length < perYear) return null
  return total / sum(before.map(({ amount }) => amount)) - 1
}

/**
 * The days on which the yearly payout can change, oldest first: every ex-date, and the days on
 * which a payout is a year old without a new one in its place.
 */
export function payoutCheckDays(payouts: TrustPayout[], perYear: number, today: string) {
  const days = payouts.flatMap(({ exDate }) => {
    const over = dayAfter(exDate, ONE_YEAR)
    const isMissed = over <= today && !lastYearOf(payouts, perYear, over).isFull
    return isMissed ? [exDate, over] : [exDate]
  })
  return [...new Set(days)].sort()
}

export interface PayoutSplit {
  parts: { kind: PayoutKind; amount: number; share: number }[]
  total: number
  /** The part that is the investor's own money, from 0 to 1 */
  ownShare: number
}

/** What several payouts were made of together. Null if that isn't known for all of them. */
export function splitOf(payouts: TrustPayout[]): PayoutSplit | null {
  const parts = payouts.flatMap((payout) => payout.parts ?? [])
  if (payouts.length === 0 || payouts.some((payout) => !payout.parts)) return null
  const total = sum(parts.map(({ amount }) => amount))
  const partOf = (kind: PayoutKind) =>
    sum(parts.filter((part) => part.kind === kind).map(({ amount }) => amount))
  return {
    parts: payoutKinds
      .map((kind) => ({ kind, amount: partOf(kind), share: partOf(kind) / total }))
      .filter(({ amount }) => amount > 0),
    total,
    ownShare: partOf('ownMoney') / total,
  }
}

/** The end of the year that a payout counts for: 31 March in India, 31 December in the US. */
function yearEnd(exDate: string, market: Market) {
  const year = Number(exDate.slice(0, 4))
  if (market === 'US') return `${year}-12-31`
  return `${exDate.slice(5, 7) <= '03' ? year : year + 1}-03-31`
}

/** Payouts by financial year, oldest first. */
export function payoutYears(payouts: TrustPayout[], perYear: number, market: Market) {
  const byYear = new Map<string, TrustPayout[]>()
  for (const payout of payouts) {
    const end = yearEnd(payout.exDate, market)
    byYear.set(end, [...(byYear.get(end) ?? []), payout])
  }
  return [...byYear].map(([endDate, ofYear]) => ({
    endDate,
    total: sum(ofYear.map(({ amount }) => amount)),
    split: splitOf(ofYear),
    /** False for the year in progress and the one in which a trust started */
    isFull: ofYear.length >= perYear,
  }))
}

/**
 * The newest split that can be shown for about a year: of the last twelve months, or of the last
 * year for which it is known, as US trusts publish it once a year. `endDate` is that year then.
 */
export function newestSplit(payouts: TrustPayout[], perYear: number, market: Market) {
  const recent = splitOf(payouts.slice(-perYear))
  if (recent) return { split: recent, endDate: null }
  const year = payoutYears(payouts, perYear, market).findLast(({ split }) => split)
  return year?.split ? { split: year.split, endDate: year.endDate } : null
}

/**
 * What a trust pays at a price, on a `YYYY-MM-DD` date. There is no yield without a full year of
 * payouts, as it would look too low. The split can be that of an earlier year, but not of a trust
 * that stopped paying.
 */
export function payoutFigures(
  { payouts, payoutsPerYear }: Pick<TrustFacts, 'payouts' | 'payoutsPerYear'>,
  market: Market,
  price: number,
  today: string,
) {
  const { count, total, isFull } = lastYearOf(payouts, payoutsPerYear, today)
  const newest = count > 0 ? newestSplit(payouts, payoutsPerYear, market) : null
  const payoutYield = isFull ? total / price : null
  return {
    /** Payouts in the last twelve months */
    count,
    payoutYield,
    /** The yield without the investor's own money */
    earnedYield:
      payoutYield === null || newest === null ? null : payoutYield * (1 - newest.split.ownShare),
    newest,
  }
}

/**
 * Whether payouts are missing at the start of a period, as the trust only began to pay later.
 * Null if they aren't. `from` is the first ex-date, or null for a trust that never paid.
 */
export function lateStart(payouts: TrustPayout[], perYear: number, start: number) {
  const [first] = payouts
  if (!first) return { from: null }
  const usualWait = (ONE_YEAR / perYear) * DAY
  return Date.parse(first.exDate) > start + usualWait ? { from: first.exDate } : null
}
