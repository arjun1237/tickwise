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
  /** Why someone would want it, for beginners */
  help: string
  terms: TermId[]
}

export const conditionWords: Record<ConditionKind, ConditionWords> = {
  priceAbove: {
    name: 'Price floor',
    before: 'Price stays at or above',
    after: '',
    help: 'A price at which you would want to think again.',
    terms: ['brokenCondition'],
  },
  priceBelow: {
    name: 'Price ceiling',
    before: 'Price stays at or below',
    after: '',
    help: 'For something you only want while it costs less than this.',
    terms: ['brokenCondition'],
  },
  trend: {
    name: 'Above its 200-day average',
    before: 'Price stays above its 200-day average',
    after: '',
    help: 'A common sign of whether the long trend points up.',
    terms: ['sma', 'trend'],
  },
  fall: {
    name: 'Fall from its high',
    before: 'Price stays within',
    after: 'of its highest close',
    help: 'Counts from the highest close since you wrote the thesis, so it moves up with the price.',
    terms: ['fallFromHigh'],
  },
  salesGrowth: {
    name: 'Sales growth',
    before: 'Sales grow by at least',
    after: 'a year',
    help: 'Whether people buy more from the company than the year before.',
    terms: ['revenue'],
  },
  earningsGrowth: {
    name: 'Profit growth',
    before: 'Profit per share grows by at least',
    after: 'a year',
    help: 'The yearly average over 3 years, so one odd year counts for less.',
    terms: ['epsGrowth', 'eps'],
  },
  returnOnEquity: {
    name: 'ROE',
    before: 'ROE stays at',
    after: 'or more',
    help: "How much profit the company makes with its owners' money.",
    terms: ['roe'],
  },
  netMargin: {
    name: 'Net margin',
    before: 'Net margin stays at',
    after: 'or more',
    help: 'How much of its sales the company keeps as profit.',
    terms: ['netMargin'],
  },
  debtToEquity: {
    name: 'Debt',
    before: 'Debt / Equity stays at',
    after: 'or less',
    help: "How much it borrowed compared with its owners' money.",
    terms: ['debtToEquity'],
  },
  dividend: {
    name: 'Dividend not cut',
    before: "The dividend isn't cut",
    after: '',
    help: 'The dividend per share of a year is at least that of the year before.',
    terms: ['dividend'],
  },
  payout: {
    name: 'Payout not cut',
    before: "The yearly payout isn't cut",
    after: '',
    help: 'Compares what it paid in the last twelve months with the twelve before, at every payout. A missed payout counts too.',
    terms: ['trustPayout'],
  },
  priceToEarnings: {
    name: 'P/E ratio',
    before: 'P/E ratio stays at',
    after: 'or less',
    help: 'Rises when the price runs ahead of the profit.',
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
