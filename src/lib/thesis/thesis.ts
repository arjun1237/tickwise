import type { SavedInstrument } from '@/lib/market/instruments'
import type { Instrument } from '@/lib/schemas/market-data'

import type { Condition, ConditionKind } from './conditions'

/** Something the user changed after writing the thesis. */
export type Change = { at: number } & (
  | {
      kind: ConditionKind
      /** The limit before, or null if the condition was added */
      from: number | null
      /** The limit after, or null if the condition was removed */
      to: number | null
      /** Whether the condition was broken at that time */
      wasBroken: boolean
    }
  | { kind: 'reason'; before: string }
)

/** Why the user owns or wants a stock, an ETF or a trust, with what has to stay true for that. */
export interface Thesis extends SavedInstrument {
  type?: ThesisType
  view: 'own' | 'want'
  /** In the user's own words. Can be empty. */
  reason: string
  conditions: Condition[]
  startedAt: number
  /** When it was written */
  price: number
  /** Oldest first */
  changes: Change[]
}

/** Nobody can own an index. */
export type ThesisType = 'stock' | 'etf' | 'trust'
export type ThesisInstrument = Extract<Instrument, { type: ThesisType }>

/** What the user fills in. */
export interface Draft {
  view: Thesis['view']
  reason: string
  conditions: Pick<Condition, 'kind' | 'limit'>[]
}

export const startThesis = (
  { symbol, type }: { symbol: string; type: ThesisType },
  draft: Draft,
  price: number,
  now = Date.now(),
): Thesis => ({
  symbol,
  type,
  ...draft,
  conditions: draft.conditions.map((condition) => ({ ...condition, since: now })),
  startedAt: now,
  price,
  changes: [],
})

/**
 * Applies an edit. Conditions that stay the same keep their history, and everything else is
 * noted, so the user can see later whether they moved the goalposts.
 */
export function editThesis(
  thesis: Thesis,
  draft: Draft,
  broken: ConditionKind[],
  now = Date.now(),
): Thesis {
  const changes: Change[] = []
  const note = (kind: ConditionKind, from: number | null, to: number | null) =>
    changes.push({ at: now, kind, from, to, wasBroken: broken.includes(kind) })

  if (draft.reason !== thesis.reason && thesis.reason !== '') {
    changes.push({ at: now, kind: 'reason', before: thesis.reason })
  }
  const conditions = draft.conditions.map(({ kind, limit }): Condition => {
    const before = thesis.conditions.find((condition) => condition.kind === kind)
    if (before?.limit === limit) return before
    note(kind, before?.limit ?? null, limit)
    return { kind, limit, since: now }
  })
  for (const { kind, limit } of thesis.conditions) {
    if (!conditions.some((condition) => condition.kind === kind)) note(kind, limit, null)
  }
  return { ...thesis, ...draft, conditions, changes: [...thesis.changes, ...changes] }
}
