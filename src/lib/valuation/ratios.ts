import type { FinancialYear, KeyRatios } from '@/lib/schemas/fundamentals'

// Every ratio is null where it would mislead, such as a P/E for a company that makes a loss.
// Lists of years are always oldest first.

const GROWTH_YEARS = 3
/** With fewer companies than this, a sector median says little. */
export const FEWEST_PEERS = 3
/** Differences up to this share of the usual value count as no difference. */
const SIMILAR = 0.03

export const priceToEarnings = (price: number, earningsPerShare: number) =>
  earningsPerShare > 0 ? price / earningsPerShare : null

export const returnOnEquity = ({ netProfit, equity }: FinancialYear) =>
  equity > 0 ? netProfit / equity : null

export const debtToEquity = ({ debt, equity }: FinancialYear) =>
  debt !== null && equity > 0 ? debt / equity : null

export const netMargin = ({ netProfit, revenue }: FinancialYear) => netProfit / revenue

/** Growth from one year to the next. Means nothing when it starts from zero or a loss. */
export const growth = (value: number, previous: number | undefined) =>
  previous !== undefined && previous > 0 ? value / previous - 1 : null

/**
 * Average yearly growth of the profit per share over the last years. Nothing without that many
 * years, or if either end was a loss.
 */
export function averageGrowth(years: FinancialYear[], span: number) {
  const last = years.at(-1)?.earningsPerShare
  const first = years.at(-1 - span)?.earningsPerShare
  if (last === undefined || first === undefined || first <= 0 || last <= 0) return null
  return (last / first) ** (1 / span) - 1
}

/** Average yearly growth of the profit per share over the last 3 years. */
export const earningsGrowth = (years: FinancialYear[]) => averageGrowth(years, GROWTH_YEARS)

export function keyRatios(price: number, years: FinancialYear[]): KeyRatios {
  const latest = years.at(-1)!
  return {
    priceToEarnings: priceToEarnings(price, latest.earningsPerShare),
    returnOnEquity: returnOnEquity(latest),
    debtToEquity: debtToEquity(latest),
    earningsGrowth: earningsGrowth(years),
    dividendYield: latest.dividendPerShare / price,
  }
}

const isKnown = (value: number | null) => value !== null

function median(values: number[]) {
  const sorted = [...values].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 1 ? sorted[middle]! : (sorted[middle - 1]! + sorted[middle]!) / 2
}

/** The middle value of each ratio in a sector, which one odd company can't distort. */
export function sectorMedians(companies: KeyRatios[]): KeyRatios | null {
  if (companies.length < FEWEST_PEERS) return null
  const middle = (name: keyof KeyRatios) => {
    const known = companies.map((ratios) => ratios[name]).filter(isKnown)
    return known.length < FEWEST_PEERS ? null : median(known)
  }
  return {
    priceToEarnings: middle('priceToEarnings'),
    returnOnEquity: middle('returnOnEquity'),
    debtToEquity: middle('debtToEquity'),
    earningsGrowth: middle('earningsGrowth'),
    dividendYield: middle('dividendYield'),
  }
}

/** Average of a ratio over the last 5 years, leaving out years without one. */
export function fiveYearAverage(
  years: FinancialYear[],
  ratio: (year: FinancialYear) => number | null,
) {
  const known = years.slice(-5).map(ratio).filter(isKnown)
  return known.length === 0 ? null : known.reduce((sum, value) => sum + value, 0) / known.length
}

/** Where a value stands compared with what is usual. */
export function compare(value: number, usual: number): 'above' | 'below' | 'near' {
  if (Math.abs(value - usual) <= Math.abs(usual) * SIMILAR) return 'near'
  return value > usual ? 'above' : 'below'
}

/** How many years in a row a ratio has been rising or falling, up to the last one. */
export function streak(values: (number | null)[]): { way: 'rising' | 'falling'; years: number } {
  const wayAt = (i: number) => {
    const [previous, value] = [values[i - 1], values[i]]
    if (previous == null || value == null || previous === value) return undefined
    return value > previous ? 'rising' : 'falling'
  }
  const last = values.length - 1
  const way = wayAt(last)
  if (!way) return { way: 'rising', years: 0 }
  let years = 1
  while (wayAt(last - years) === way) years++
  return { way, years }
}

/** In how many of the last 10 years the net profit was higher than the year before. */
export function profitRises(years: FinancialYear[]) {
  const recent = years.slice(-11)
  const risen = recent.filter(({ netProfit }, i) => i > 0 && netProfit > recent[i - 1]!.netProfit)
  return { risen: risen.length, years: Math.max(0, recent.length - 1) }
}

/** How many years in a row a dividend was paid, up to the last one. */
export function dividendYears(years: FinancialYear[]) {
  const lastWithout = years.findLastIndex(({ dividendPerShare }) => dividendPerShare === 0)
  return years.length - 1 - lastWithout
}
