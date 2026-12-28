import type { EtfFacts, Trust } from '@/lib/schemas/market-data'

export interface FundCount {
  count: number
  /** Null without a fund */
  lowestFee: number | null
}

/** What a market offers besides single companies. Each kind on its own, as they never mix. */
export function countWays(etfs: Pick<EtfFacts, 'holds' | 'yearlyFee'>[], trusts: Trust[]) {
  const countFunds = (funds: typeof etfs): FundCount => ({
    count: funds.length,
    lowestFee: funds.length > 0 ? Math.min(...funds.map(({ yearlyFee }) => yearlyFee)) : null,
  })
  return {
    companies: countFunds(
      etfs.filter(({ holds }) => holds === 'manySectors' || holds === 'oneSector'),
    ),
    gold: countFunds(etfs.filter(({ holds }) => holds === 'gold')),
    reits: trusts.filter(({ kind }) => kind === 'reit').length,
    invits: trusts.filter(({ kind }) => kind === 'invit').length,
  }
}
