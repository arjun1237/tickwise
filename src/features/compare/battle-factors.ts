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
}

const show = (value: number | null, format: (value: number) => string) =>
  value === null ? null : format(value)

export const factorTexts: Record<Factor, FactorText> = {
  value: {
    name: 'Value',
    figure: 'P/E ratio',
    term: 'pe',
    show: ({ ratios }) => show(ratios.priceToEarnings, (value) => formatRatio(value)),
  },
  quality: {
    name: 'Quality',
    figure: 'ROE',
    term: 'roe',
    show: ({ ratios }) => show(ratios.returnOnEquity, formatShare),
  },
  safety: {
    name: 'Low debt',
    figure: 'Debt / Equity',
    term: 'debtToEquity',
    show: ({ ratios }) => show(ratios.debtToEquity, (value) => formatRatio(value, 2)),
  },
  growth: {
    name: 'Growth',
    figure: 'EPS growth (3-yr)',
    term: 'epsGrowth',
    show: ({ ratios }) => show(ratios.earningsGrowth, formatGrowth),
  },
  steadiness: {
    name: 'Steadiness',
    figure: 'Years profit rose',
    term: 'netProfit',
    show: ({ profitRises: { risen, years } }) => (years > 0 ? `${risen} of ${years}` : null),
  },
  trend: {
    name: 'Price trend',
    figure: 'Price over a year',
    term: 'trend',
    show: ({ yearChange }) => show(yearChange, formatGrowth),
  },
}
