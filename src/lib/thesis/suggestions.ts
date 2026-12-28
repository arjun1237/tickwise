import {
  conditionKinds,
  conditionRules,
  preview,
  type ConditionKind,
  type Facts,
} from './conditions'

/** Common reasons to own something, with the conditions that check them. */
export const ideas = {
  steady: ['returnOnEquity', 'earningsGrowth', 'debtToEquity'],
  growing: ['salesGrowth', 'earningsGrowth', 'netMargin'],
  dividends: ['dividend', 'returnOnEquity', 'debtToEquity'],
  payouts: ['payout'],
  fairPrice: ['priceToEarnings', 'earningsGrowth'],
  rising: ['trend', 'fall'],
} as const satisfies Record<string, ConditionKind[]>
export type IdeaId = keyof typeof ideas

const FALL = 0.2

/** Two digits are enough for a limit that the user is meant to change. */
function twoDigits(price: number) {
  const unit = 10 ** (Math.floor(Math.log10(price)) - 1)
  return Number((Math.round(price / unit) * unit).toFixed(2))
}
const wholePercent = (ratio: number) => Math.max(0, Math.floor(ratio * 100) / 100)

/** A limit somewhat worse than the figure now, so an ordinary change doesn't break it. */
export function suggestLimit(kind: ConditionKind, facts: Facts): number {
  const { fixed } = conditionRules[kind]
  if (fixed !== undefined) return fixed
  const now = Date.now()
  const { value } = preview(kind, 0, facts, now)
  switch (kind) {
    case 'priceAbove':
      return twoDigits((value ?? 100) * 0.85)
    case 'priceBelow':
      return twoDigits((value ?? 100) * 1.15)
    case 'fall':
      return FALL
    case 'salesGrowth':
    case 'earningsGrowth':
      return wholePercent((value ?? 0) * 0.5)
    case 'debtToEquity':
      return Math.ceil(Math.max(value ?? 1, 0.1) * 12.5) / 10
    case 'priceToEarnings':
      return Math.ceil((value ?? 25) * 1.25)
    default:
      return wholePercent((value ?? 0.1) * 0.8)
  }
}

/** The conditions that say something here: no debt limit for a bank, only prices for an ETF. */
export const offeredKinds = (facts: Facts): ConditionKind[] =>
  conditionKinds.filter((kind) => preview(kind, 0, facts, Date.now()).holds !== null)

/** The common reasons with at least one of these conditions. */
export const offeredIdeas = (offered: ConditionKind[]) =>
  (Object.keys(ideas) as IdeaId[]).filter((id) => ideas[id].some((kind) => offered.includes(kind)))
