import type { TermId } from '@/lib/glossary'
import type { ConditionKind } from '@/lib/thesis/conditions'
import type { IdeaId } from '@/lib/thesis/suggestions'
import type { ThesisType } from '@/lib/thesis/thesis'

interface ConditionWords {
  /** For the list to add one from */
  name: string
  /** Around the box with the limit */
  before: string
  after: string
  terms: TermId[]
}

export const conditionWords: Record<ConditionKind, ConditionWords> = {
  priceAbove: {
    name: 'Price floor',
    before: 'Price stays at or above',
    after: '',
    terms: ['brokenCondition'],
  },
  priceBelow: {
    name: 'Price ceiling',
    before: 'Price stays at or below',
    after: '',
    terms: ['brokenCondition'],
  },
  trend: {
    name: 'Above its 200-day average',
    before: 'Price stays above its 200-day average',
    after: '',
    terms: ['sma', 'trend'],
  },
  fall: {
    name: 'Fall from its high',
    before: 'Price stays within',
    after: 'of its highest close',
    terms: ['fallFromHigh'],
  },
  salesGrowth: {
    name: 'Sales growth',
    before: 'Sales grow by at least',
    after: 'a year',
    terms: ['revenue'],
  },
  earningsGrowth: {
    name: 'Profit growth',
    before: 'Profit per share grows by at least',
    after: 'a year',
    terms: ['epsGrowth', 'eps'],
  },
  returnOnEquity: {
    name: 'ROE',
    before: 'ROE stays at',
    after: 'or more',
    terms: ['roe'],
  },
  netMargin: {
    name: 'Net margin',
    before: 'Net margin stays at',
    after: 'or more',
    terms: ['netMargin'],
  },
  debtToEquity: {
    name: 'Debt',
    before: 'Debt / Equity stays at',
    after: 'or less',
    terms: ['debtToEquity'],
  },
  dividend: {
    name: 'Dividend not cut',
    before: "The dividend isn't cut",
    after: '',
    terms: ['dividend'],
  },
  payout: {
    name: 'Payout not cut',
    before: "The yearly payout isn't cut",
    after: '',
    terms: ['trustPayout'],
  },
  priceToEarnings: {
    name: 'P/E ratio',
    before: 'P/E ratio stays at',
    after: 'or less',
    terms: ['pe'],
  },
}

/** Until the user chooses an idea. */
export const firstExample: Record<ThesisType, string> = {
  stock: 'It earns well year after year and doesn’t need much debt.',
  etf: 'I put a fixed amount into it every month, for at least ten years.',
  trust: 'Its rents or fees pay me an income several times a year.',
}

export const ideaWords: Record<IdeaId, { name: string; example: string }> = {
  steady: {
    name: 'Steady business',
    example: 'It earns well year after year and doesn’t need much debt.',
  },
  growing: { name: 'Growing fast', example: 'It sells more every year and keeps its margins.' },
  dividends: { name: 'Pays dividends', example: 'It pays me a dividend I can count on.' },
  payouts: { name: 'Regular payouts', example: 'I count on the income it pays me every year.' },
  fairPrice: {
    name: 'Fair price',
    example: 'Its profit grows, and the price isn’t too high for that.',
  },
  rising: { name: 'Rising price', example: 'The long trend points up, and I follow it.' },
}
