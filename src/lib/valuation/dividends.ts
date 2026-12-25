import type { FinancialYear } from '@/lib/schemas/fundamentals'

/** The part of the profit that was paid out. Nothing for a year without a profit. */
export const payoutRatio = ({ dividendPerShare, earningsPerShare }: FinancialYear) =>
  earningsPerShare > 0 ? dividendPerShare / earningsPerShare : null

export type DividendChange = 'started' | 'raised' | 'held' | 'cut' | 'stopped' | 'none'

/** What a company did with its dividend compared with the year before. */
export function dividendChange(
  { dividendPerShare: now }: FinancialYear,
  { dividendPerShare: before }: FinancialYear,
): DividendChange {
  if (now === before) return now === 0 ? 'none' : 'held'
  if (before === 0) return 'started'
  if (now === 0) return 'stopped'
  return now > before ? 'raised' : 'cut'
}

/** How often the dividend went up or down, over years that are oldest first. */
export function dividendRecord(years: FinancialYear[]) {
  const changes = years.slice(1).map((year, i) => dividendChange(year, years[i]!))
  const count = (...kinds: DividendChange[]) =>
    changes.filter((change) => kinds.includes(change)).length
  return {
    /** Years with an earlier one to compare with */
    compared: changes.length,
    raised: count('raised', 'started'),
    lowered: count('cut', 'stopped'),
  }
}
