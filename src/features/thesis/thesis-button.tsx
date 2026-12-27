import { useQuery } from '@tanstack/react-query'
import { Link, linkOptions } from '@tanstack/react-router'
import { NotebookPenIcon } from 'lucide-react'

import { thesisFactsQuery } from '@/data/queries/thesis'
import { useThesesIfAny } from '@/data/storage/theses'
import type { Stock } from '@/lib/schemas/market-data'
import { judge } from '@/lib/thesis/conditions'
import { Button } from '@/ui-lib/primitives/button'

/** Opens the form for a thesis on the page of the stock, or says how the one there is doing. */
export function ThesisButton({ stock: { symbol } }: { stock: Stock }) {
  const thesis = useThesesIfAny().find((item) => item.symbol === symbol)
  const { data: facts } = useQuery({ ...thesisFactsQuery(symbol), enabled: thesis !== undefined })
  const broken =
    thesis && facts
      ? thesis.conditions.filter(
          (condition) => judge(condition, facts, thesis.startedAt).status === 'broken',
        ).length
      : 0
  // Both are links, so the focus has a place to return to after saving
  const target = thesis
    ? linkOptions({ to: '/theses', search: { stock: symbol } })
    : linkOptions({
        to: '/stocks/$symbol',
        params: { symbol },
        search: { form: 'thesis' },
        state: { isModal: true },
        resetScroll: false,
      })
  return (
    <Button asChild variant="outline" size="lg">
      <Link {...target}>
        <NotebookPenIcon className={broken > 0 ? 'text-warning' : undefined} />
        {!thesis ? 'Start a thesis' : broken > 0 ? `Thesis: ${broken} broken` : 'Your thesis'}
      </Link>
    </Button>
  )
}
