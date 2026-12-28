import { formatFinancialYear } from '@/lib/format/times'
import type { Market, PayoutKind } from '@/lib/schemas/market-data'

/** What one part of a trust is called: units in India, shares in the US. */
export const unitOf = (market: Market) => (market === 'IN' ? 'unit' : 'share')

/** A year of payouts by the date it ends on: `FY26` in India, `2025` in the US. */
export const payoutYearName = (endDate: string, market: Market) =>
  market === 'IN' ? formatFinancialYear(endDate) : endDate.slice(0, 4)

export const kindWords: Record<PayoutKind, { name: string; meaning: string }> = {
  income: { name: 'Income', meaning: 'Mostly rent, after all costs.' },
  dividend: {
    name: 'Dividends',
    meaning: 'Profit of the companies that the trust owns, which hold the buildings or lines.',
  },
  interest: { name: 'Interest', meaning: 'Paid by those companies on loans from the trust.' },
  capitalGain: {
    name: 'Gains from sales',
    meaning: 'From selling property for more than it cost.',
  },
  other: { name: 'Other income', meaning: 'Such as interest on cash in the bank.' },
  ownMoney: {
    name: 'Your own money coming back',
    meaning: 'Doesn’t count as earned, so it isn’t a gain.',
  },
}

/** Why a payout can hold the investor's own money, which has other reasons in each market. */
export const ownMoneyReason: Record<Market, string> = {
  IN: 'The trust lends money to the companies it owns. When they repay a loan, it passes that on to you. The cash often comes from rent or tolls all the same, but it is a repayment and not income.',
  US: 'The trust paid out more than its profit for tax. That is common, as buildings lose value on paper every year without costing any cash. For tax, this part lowers the price you paid instead of counting as income.',
}
