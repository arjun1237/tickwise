import { formatGrowth, formatRatio, formatShare } from '@/lib/format/numbers'
import type { TermId } from '@/lib/glossary'
import type { Factor } from '@/lib/valuation/battle'
import type { Company } from '@/lib/valuation/peers'

interface FactorText {
  name: string
  /** The figure that decides it */
  figure: string
  term: TermId
  show: (company: Company) => string | null
  /** Why the winner won, for beginners */
  win: (ticker: string) => string
}

const show = (value: number | null, format: (value: number) => string) =>
  value === null ? null : format(value)

export const factorTexts: Record<Factor, FactorText> = {
  value: {
    name: 'Value',
    figure: 'P/E ratio',
    term: 'pe',
    show: ({ ratios }) => show(ratios.priceToEarnings, (value) => formatRatio(value)),
    win: (ticker) => `You pay less for each 1 of ${ticker}'s profit`,
  },
  quality: {
    name: 'Quality',
    figure: 'ROE',
    term: 'roe',
    show: ({ ratios }) => show(ratios.returnOnEquity, formatShare),
    win: (ticker) => `${ticker} earns more on its owners' money`,
  },
  safety: {
    name: 'Low debt',
    figure: 'Debt / Equity',
    term: 'debtToEquity',
    show: ({ ratios }) => show(ratios.debtToEquity, (value) => formatRatio(value, 2)),
    win: (ticker) => `${ticker} owes less for each 1 of its owners' money`,
  },
  growth: {
    name: 'Growth',
    figure: 'EPS growth (3-yr)',
    term: 'epsGrowth',
    show: ({ ratios }) => show(ratios.earningsGrowth, formatGrowth),
    win: (ticker) => `${ticker}'s profit per share grew faster`,
  },
  steadiness: {
    name: 'Steadiness',
    figure: 'Years profit rose',
    term: 'netProfit',
    show: ({ profitRises: { risen, years } }) => (years > 0 ? `${risen} of ${years}` : null),
    win: (ticker) => `${ticker}'s profit rose in more years`,
  },
  trend: {
    name: 'Price trend',
    figure: 'Price over a year',
    term: 'trend',
    show: ({ yearChange }) => show(yearChange, formatGrowth),
    win: (ticker) => `${ticker}'s price did better over the past year`,
  },
}
