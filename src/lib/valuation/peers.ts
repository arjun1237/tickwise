import type { CompanyRatios, KeyRatios } from '@/lib/schemas/fundamentals'
import type { Stock } from '@/lib/schemas/market-data'

import { FEWEST_PEERS } from './ratios'

interface Rule {
  better: 'above' | 'below'
  /** Smaller differences than this never count, as near zero any difference is a big share. */
  step: number
}

/** Differences up to this share of the other company's ratio count as none. */
const SIMILAR = 0.1

/**
 * What counts as stronger. The dividend yield is left out: a high one can also mean that the
 * price has collapsed, and a company that grows often pays none.
 */
const rules = {
  priceToEarnings: { better: 'below', step: 0 },
  returnOnEquity: { better: 'above', step: 0.01 },
  debtToEquity: { better: 'below', step: 0.05 },
  earningsGrowth: { better: 'above', step: 0.01 },
} as const satisfies Partial<Record<keyof KeyRatios, Rule>>

export type ComparedRatio = keyof typeof rules

export interface Comparison {
  ratio: ComparedRatio
  value: number
  /** The same ratio of the company it is compared with */
  other: number
  result: 'better' | 'similar' | 'worse'
}

/** Compares two companies on each ratio that both have. */
export function compareRatios(mine: KeyRatios, theirs: KeyRatios): Comparison[] {
  return (Object.keys(rules) as ComparedRatio[]).flatMap((ratio) => {
    const [value, other] = [mine[ratio], theirs[ratio]]
    if (value === null || other === null) return []
    const { better, step } = rules[ratio]
    const difference = better === 'above' ? value - other : other - value
    const isSimilar = Math.abs(difference) <= Math.max(step, Math.abs(other) * SIMILAR)
    const result = isSimilar ? 'similar' : difference > 0 ? 'better' : 'worse'
    return [{ ratio, value, other, result }]
  })
}

export const countBetter = (comparisons: Comparison[]) =>
  comparisons.filter(({ result }) => result === 'better').length

/** Better on at least this many more ratios than it is worse on. */
const CLEAR_LEAD = 2
/** Companies up to this many times bigger or smaller count as similar in size. */
const SIMILAR_SIZE = 2

export interface Company extends CompanyRatios {
  stock: Stock
  /** What all its shares are worth */
  value: number
}

export interface StrongerCompany {
  company: Company
  /** What makes it similar */
  link: 'sector' | 'size'
  comparisons: Comparison[]
}

/**
 * Companies in the same market with clearly stronger ratios, the clearest first. Looks in the
 * same sector before it looks at other companies of a similar size, as ratios mean most within
 * a sector. A company that makes a loss is never one of them.
 */
export function findStronger(company: Company, market: Company[], limit: number) {
  const similar = market
    .filter(({ symbol }) => symbol !== company.symbol)
    .flatMap((other) => {
      const timesBigger = Math.max(other.value / company.value, company.value / other.value)
      const isSameSector = other.stock.sector === company.stock.sector
      if (!isSameSector && timesBigger > SIMILAR_SIZE) return []
      const link = isSameSector ? ('sector' as const) : ('size' as const)
      return [{ other, link, timesBigger }]
    })
  const found = similar
    .filter(({ other }) => other.ratios.priceToEarnings !== null)
    .map(({ other, link, timesBigger }) => {
      const comparisons = compareRatios(other.ratios, company.ratios)
      const worse = comparisons.filter(({ result }) => result === 'worse').length
      const lead = countBetter(comparisons) - worse
      return { company: other, link, comparisons, lead, timesBigger }
    })
    .filter(({ lead }) => lead >= CLEAR_LEAD)
    .sort(
      (a, b) =>
        Number(b.link === 'sector') - Number(a.link === 'sector') ||
        b.lead - a.lead ||
        a.timesBigger - b.timesBigger,
    )
  return {
    /** Similar companies that were looked at */
    checked: similar.length,
    stronger: found
      .slice(0, limit)
      .map(({ company: other, link, comparisons }): StrongerCompany => ({
        company: other,
        link,
        comparisons,
      })),
  }
}

export interface SectorRank {
  ratio: ComparedRatio
  /** 1 is the best. Equal values share a place. */
  rank: number
  of: number
}

/**
 * Where a company stands on each ratio among those of its sector in the same market. Leaves out
 * a ratio that it lacks or that too few of them have.
 */
export function rankInSector(company: Company, market: Company[]): SectorRank[] {
  const sector = market.filter(({ stock }) => stock.sector === company.stock.sector)
  return (Object.keys(rules) as ComparedRatio[]).flatMap((ratio) => {
    const value = company.ratios[ratio]
    const known = sector.map(({ ratios }) => ratios[ratio]).filter((other) => other !== null)
    if (value === null || known.length < FEWEST_PEERS) return []
    const isAbove = rules[ratio].better === 'above'
    const ahead = known.filter((other) => (isAbove ? other > value : other < value)).length
    return [{ ratio, rank: ahead + 1, of: known.length }]
  })
}
