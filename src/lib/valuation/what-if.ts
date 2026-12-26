import type { FinancialYear, KeyRatios } from '@/lib/schemas/fundamentals'
import type { Market } from '@/lib/schemas/market-data'

import { payoutRatio } from './dividends'
import { averageGrowth, fiveYearAverage, priceToEarnings, returnOnEquity } from './ratios'

// What a share would be worth if some assumptions came true. It counts what a shareholder gets:
// the dividends on the way and the price of the share at the end. The accounts have no free cash
// flow, so this is not the usual DCF of a company's cash.

export const spans = [5, 10] as const
export type Span = (typeof spans)[number]

export interface Assumptions {
  /** Of the profit per share, every year */
  growth: number
  /** What people pay for the profit at the end */
  endPe: number
  /** The yearly return the user wants for the risk */
  wanted: number
  span: Span
}

/** What the sliders offer. The figures can lie outside, when the price counts on more. */
export const limits = {
  growth: { min: -0.2, max: 0.4, step: 0.005 },
  endPe: { min: 5, max: 80, step: 0.5 },
  wanted: { min: 0.05, max: 0.25, step: 0.005 },
} as const

/** Only starting points: round numbers, as nobody can say what return is right for someone. */
export const startWanted: Record<Market, number> = { IN: 0.12, US: 0.1 }

/** What the calculation needs to know about a company. */
export interface Basis {
  /** Profit per share of the latest year. Has to be above zero. */
  earnings: number
  /** The part of the profit that is paid out, as on average over 5 years. At most all of it. */
  payout: number
}

/** Nothing for a company that made a loss: a loss can't grow into a profit at a yearly rate. */
export function basisOf(years: FinancialYear[]): Basis | null {
  const { earningsPerShare } = years.at(-1)!
  if (earningsPerShare <= 0) return null
  return {
    earnings: earningsPerShare,
    payout: Math.min(fiveYearAverage(years, payoutRatio) ?? 0, 1),
  }
}

export interface Worth {
  /** Profit per share in the last year */
  endEarnings: number
  /** Price of the share then */
  endPrice: number
  /** All dividends on the way, in the money of their time */
  dividends: number
  /** What the end price is worth today */
  fromPrice: number
  /** What the dividends are worth today */
  fromDividends: number
  /** Both together: paying this today would give exactly the wanted return */
  today: number
}

export function worthOf(
  { earnings, payout }: Basis,
  { growth, endPe, wanted, span }: Assumptions,
): Worth {
  let profit = earnings
  let dividends = 0
  let fromDividends = 0
  for (let year = 1; year <= span; year++) {
    profit *= 1 + growth
    dividends += profit * payout
    fromDividends += (profit * payout) / (1 + wanted) ** year
  }
  const endPrice = profit * endPe
  const fromPrice = endPrice / (1 + wanted) ** span
  return {
    endEarnings: profit,
    endPrice,
    dividends,
    fromPrice,
    fromDividends,
    today: fromPrice + fromDividends,
  }
}

const LOWEST_RATE = -0.95
const HIGHEST_RATE = 5

/** The rate at which a rising function reaches zero. Nothing if it doesn't within the limits. */
function solve(rising: (rate: number) => number) {
  let [low, high] = [LOWEST_RATE, HIGHEST_RATE]
  if (rising(low) > 0 || rising(high) < 0) return null
  for (let turn = 0; turn < 60; turn++) {
    const middle = (low + high) / 2
    if (rising(middle) < 0) low = middle
    else high = middle
  }
  return (low + high) / 2
}

/** Reverse DCF: how fast the profit has to grow for a share to be worth its price. */
export const growthInPrice = (
  basis: Basis,
  price: number,
  assumptions: Omit<Assumptions, 'growth'>,
) => solve((growth) => worthOf(basis, { ...assumptions, growth }).today - price)

/** What someone who buys at this price would earn a year if the assumptions came true. */
export const returnAt = (basis: Basis, price: number, assumptions: Omit<Assumptions, 'wanted'>) =>
  solve((wanted) => price - worthOf(basis, { ...assumptions, wanted }).today)

/** The profit per share that would give the wanted return, for a company without one to grow. */
export const profitNeeded = (price: number, { endPe, wanted, span }: Omit<Assumptions, 'growth'>) =>
  (price * (1 + wanted) ** span) / endPe

export type PeSource = 'sector' | 'past' | 'now'
export interface KnownPe {
  source: PeSource
  value: number
}

/**
 * The P/E figures to choose from, the starting point first. The sector comes before the P/E now:
 * with that one, the growth in the price would be nearly the same for every stock.
 */
export function knownPes(
  price: number,
  years: FinancialYear[],
  sector: KeyRatios | null,
): KnownPe[] {
  const values: [PeSource, number | null | undefined][] = [
    ['sector', sector?.priceToEarnings],
    [
      'past',
      fiveYearAverage(years, ({ closingPrice, earningsPerShare }) =>
        priceToEarnings(closingPrice, earningsPerShare),
      ),
    ],
    ['now', priceToEarnings(price, years.at(-1)!.earningsPerShare)],
  ]
  return values.flatMap(([source, value]) => (value == null ? [] : [{ source, value }]))
}

/** One of the known ones, which can follow the price, or a figure of the user's own */
export type ChosenPe = PeSource | number

/** The P/E to use. Without a choice the first known one, and nothing if there is none. */
export function resolvePe(chosen: ChosenPe | null, known: KnownPe[]) {
  if (typeof chosen === 'number') return chosen
  return (known.find(({ source }) => source === chosen) ?? known[0])?.value ?? null
}

/** The longest past growth there is: over ten years, or as many as it has a profit for. */
export function pastGrowth(years: FinancialYear[]) {
  for (let span = Math.min(10, years.length - 1); span >= 3; span--) {
    const growth = averageGrowth(years, span)
    if (growth !== null) return { growth, span }
  }
  return null
}

/**
 * How fast a company can grow on the profit it keeps, at its usual return on equity. This
 * matters most for banks, which must hold their own money against what they lend.
 */
export function selfFundedGrowth(years: FinancialYear[], { payout }: Basis) {
  const usualReturn = fiveYearAverage(years, returnOnEquity)
  return usualReturn === null ? null : usualReturn * (1 - payout)
}

/** Growth rates closer than one point count as the same. */
export function compareGrowth(growth: number, usual: number): 'faster' | 'slower' | 'similar' {
  if (Math.abs(growth - usual) < 0.01) return 'similar'
  return growth > usual ? 'faster' : 'slower'
}
