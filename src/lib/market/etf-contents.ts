import type { Sector } from '@/lib/schemas/market-data'

import type { IndexMember } from './index-moves'

/** How much of a fund is in each sector, the largest first. Counts the covered companies only. */
export function sectorWeights(members: Pick<IndexMember, 'stock' | 'weight'>[]) {
  const weights = new Map<Sector, number>()
  for (const { stock, weight } of members) {
    weights.set(stock.sector, (weights.get(stock.sector) ?? 0) + weight)
  }
  return [...weights]
    .map(([sector, weight]) => ({ sector, weight }))
    .sort((a, b) => b.weight - a.weight)
}

const GRAMS_PER_OUNCE = 31.1034768

/** Gold is weighed in grams in India and in troy ounces in the US. */
export function goldPerUnit(gramsPerUnit: number, market: 'IN' | 'US') {
  return market === 'IN'
    ? { amount: gramsPerUnit, unit: 'gram' }
    : { amount: gramsPerUnit / GRAMS_PER_OUNCE, unit: 'ounce' }
}
