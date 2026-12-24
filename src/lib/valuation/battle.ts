import { findBest, ratioRules, type Company, type Rule } from './peers'
import { FEWEST_PEERS } from './ratios'

export const factors = ['value', 'quality', 'safety', 'growth', 'steadiness', 'trend'] as const
export type Factor = (typeof factors)[number]

interface FactorRule extends Rule {
  /** Nothing if it can't be worked out for this company */
  read: (company: Company) => number | null
}

/**
 * The first four follow the same rules as similar companies, so a round never contradicts the
 * marks beside the same figures. Market cap and dividends have no better or worse.
 */
const factorRules: Record<Factor, FactorRule> = {
  value: { ...ratioRules.priceToEarnings, read: ({ ratios }) => ratios.priceToEarnings },
  quality: { ...ratioRules.returnOnEquity, read: ({ ratios }) => ratios.returnOnEquity },
  safety: { ...ratioRules.debtToEquity, read: ({ ratios }) => ratios.debtToEquity },
  growth: { ...ratioRules.earningsGrowth, read: ({ ratios }) => ratios.earningsGrowth },
  steadiness: {
    better: 'above',
    step: 0.15, // One year in ten is too little to win by
    read: ({ profitRises: { risen, years } }) => (years > 0 ? risen / years : null),
  },
  trend: { better: 'above', step: 0.05, read: ({ yearChange }) => yearChange },
}

/**
 * The share of the other companies that a company beats on a factor, from 0 to 1. Equal ones
 * count as half beaten. Nothing without a figure, or if too few companies have one.
 */
export function standing(factor: Factor, company: Company, market: Company[]): number | null {
  const { better, read } = factorRules[factor]
  const value = read(company)
  const others = market
    .filter(({ symbol }) => symbol !== company.symbol)
    .map(read)
    .filter((other) => other !== null)
  if (value === null || others.length < FEWEST_PEERS - 1) return null
  const beaten = others.filter((other) => (better === 'above' ? value > other : value < other))
  const equal = others.filter((other) => value === other)
  return (beaten.length + equal.length / 2) / others.length
}

export type Pair<T> = [T, T]

export interface Round {
  factor: Factor
  /** Who wins: the first or second company, or neither. `unknown` if one has no figure. */
  result: 0 | 1 | 'close' | 'unknown'
  /** Whether each company has a figure */
  isKnown: Pair<boolean>
  /** How each company stands in its market */
  standings: Pair<number | null>
}

export interface Battle {
  rounds: Round[]
  /** Rounds won by each */
  wins: Pair<number>
  close: number
}

/** Compares two companies of one market factor by factor. Swapping them swaps the result. */
export function fight(companies: Pair<Company>, market: Company[]): Battle {
  const both = <T>(read: (company: Company) => T): Pair<T> => [
    read(companies[0]),
    read(companies[1]),
  ]
  const rounds = factors.map((factor): Round => {
    const rule = factorRules[factor]
    const values = both(rule.read)
    const isKnown = both((company) => rule.read(company) !== null)
    const [first, second] = findBest(rule, values)
    return {
      factor,
      result: !isKnown.every(Boolean) ? 'unknown' : first ? 0 : second ? 1 : 'close',
      isKnown,
      standings: both((company) => standing(factor, company, market)),
    }
  })
  const count = (result: Round['result']) =>
    rounds.filter((round) => round.result === result).length
  return { rounds, wins: [count(0), count(1)], close: count('close') }
}
