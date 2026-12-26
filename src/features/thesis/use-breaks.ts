import { useQueries } from '@tanstack/react-query'

import { thesisFactsQuery } from '@/data/queries/thesis'
import { useThesesIfAny } from '@/data/storage/theses'
import { isNewBreak, judge, type Condition } from '@/lib/thesis/conditions'
import type { Thesis } from '@/lib/thesis/thesis'

export interface ThesisBreaks {
  thesis: Thesis
  broken: Condition[]
  /** Those the user hasn't looked at yet */
  unseen: Condition[]
}

/**
 * The broken conditions of every thesis. Used on every page, so it never holds one up: a thesis
 * is left out while its data loads and if that fails.
 */
export function useBreaks(): ThesisBreaks[] {
  const theses = useThesesIfAny()
  const facts = useQueries({ queries: theses.map(({ symbol }) => thesisFactsQuery(symbol)) })
  return theses.flatMap((thesis, i) => {
    const data = facts[i]?.data
    if (!data) return []
    const judged = thesis.conditions.map((condition) => ({
      condition,
      judgement: judge(condition, data, thesis.startedAt),
    }))
    return [
      {
        thesis,
        broken: judged.flatMap(({ condition, judgement }) =>
          judgement.status === 'broken' ? [condition] : [],
        ),
        unseen: judged.flatMap(({ condition, judgement }) =>
          isNewBreak(condition, judgement) ? [condition] : [],
        ),
      },
    ]
  })
}
