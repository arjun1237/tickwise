import { formatFinancialYear } from '@/lib/format/times'
import type { Market, PayoutKind } from '@/lib/schemas/market-data'

/** What one part of a trust is called: units in India, shares in the US. */
export const unitOf = (market: Market) => (market === 'IN' ? 'unit' : 'share')

/** A year of payouts by the date it ends on: `FY26` in India, `2025` in the US. */
export const payoutYearName = (endDate: string, market: Market) =>
  market === 'IN' ? formatFinancialYear(endDate) : endDate.slice(0, 4)

export const kindNames: Record<PayoutKind, string> = {
  income: 'Income',
  dividend: 'Dividends',
  interest: 'Interest',
  capitalGain: 'Gains from sales',
  other: 'Other income',
  ownMoney: 'Your own money coming back',
}
