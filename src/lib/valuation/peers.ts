import type { CompanyRatios, KeyRatios } from '@/lib/schemas/fundamentals'
import type { Stock } from '@/lib/schemas/market-data'

import { compare, FEWEST_PEERS, sectorMedians } from './ratios'

/** How to tell which of two figures is better. */
export interface Rule {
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
export const ratioRules = {
  priceToEarnings: { better: 'below', step: 0 },
  returnOnEquity: { better: 'above', step: 0.01 },
  debtToEquity: { better: 'below', step: 0.05 },
  earningsGrowth: { better: 'above', step: 0.01 },
} as const satisfies Partial<Record<keyof KeyRatios, Rule>>

export type ComparedRatio = keyof typeof ratioRules

export interface Comparison {
  ratio: ComparedRatio
  value: number
  /** The same ratio of the company it is compared with */
  other: number
  result: 'better' | 'similar' | 'worse'
}

/** Whether a value of a ratio is better than another one, or too close to call. */
function judge({ better, step }: Rule, value: number, other: number): Comparison['result'] {
  const difference = better === 'above' ? value - other : other - value
  if (Math.abs(difference) <= Math.max(step, Math.abs(other) * SIMILAR)) return 'similar'
  return difference > 0 ? 'better' : 'worse'
}

/** Compares two companies on each ratio that both have. */
export function compareRatios(mine: KeyRatios, theirs: KeyRatios): Comparison[] {
  return (Object.keys(ratioRules) as ComparedRatio[]).flatMap((ratio) => {
    const [value, other] = [mine[ratio], theirs[ratio]]
    if (value === null || other === null) return []
    return [{ ratio, value, other, result: judge(ratioRules[ratio], value, other) }]
  })
}

export const countBetter = (comparisons: Comparison[]) =>
  comparisons.filter(({ result }) => result === 'better').length

export const isCompared = (ratio: keyof KeyRatios): ratio is ComparedRatio => ratio in ratioRules

/**
 * Which of several figures are the best: the very best one, and any too close to it to call.
 * None if that is all of them, as then the figure doesn't separate them.
 */
export function findBest(rule: Rule, values: (number | null)[]): boolean[] {
  const known = values.filter((value) => value !== null)
  const best = rule.better === 'above' ? Math.max(...known) : Math.min(...known)
  const isStrongest = values.map(
    (value) => value !== null && (value === best || judge(rule, value, best) === 'similar'),
  )
  const count = isStrongest.filter(Boolean).length
  return count === known.length ? values.map(() => false) : isStrongest
}

/** Which of several companies are strongest on a ratio. */
export const findStrongest = (ratio: ComparedRatio, values: (number | null)[]) =>
  findBest(ratioRules[ratio], values)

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
  return (Object.keys(ratioRules) as ComparedRatio[]).flatMap((ratio) => {
    const value = company.ratios[ratio]
    const known = sector.map(({ ratios }) => ratios[ratio]).filter((other) => other !== null)
    if (value === null || known.length < FEWEST_PEERS) return []
    const isAbove = ratioRules[ratio].better === 'above'
    const ahead = known.filter((other) => (isAbove ? other > value : other < value)).length
    return [{ ratio, rank: ahead + 1, of: known.length }]
  })
}

export interface SectorValuation {
  priceToEarnings: number
  /** The middle P/E of its sector in the same market */
  sectorPriceToEarnings: number
  /** How much more its profit costs than usual in the sector: 0.2 for 20% more */
  premium: number
  /** `near` when the difference is too small to matter */
  price: 'above' | 'below' | 'near'
  /** Its return on equity beside the middle one of the sector. Nothing if either is unknown. */
  returns: 'above' | 'below' | 'near' | null
}

/** Whether a company costs more than its sector. Says why there is no answer if there is none. */
export function valueAgainstSector(
  { stock, ratios }: Company,
  market: Company[],
): SectorValuation | 'loss' | 'few-peers' {
  if (ratios.priceToEarnings === null) return 'loss'
  const medians = sectorMedians(
    market
      .filter((other) => other.stock.market === stock.market && other.stock.sector === stock.sector)
      .map((other) => other.ratios),
  )
  const usual = medians?.priceToEarnings
  if (usual == null) return 'few-peers'
  const usualReturn = medians?.returnOnEquity
  return {
    priceToEarnings: ratios.priceToEarnings,
    sectorPriceToEarnings: usual,
    premium: ratios.priceToEarnings / usual - 1,
    price: compare(ratios.priceToEarnings, usual),
    returns:
      ratios.returnOnEquity === null || usualReturn == null
        ? null
        : compare(ratios.returnOnEquity, usualReturn),
  }
}
