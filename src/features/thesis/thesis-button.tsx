import { useQuery } from '@tanstack/react-query'
import { Link, linkOptions } from '@tanstack/react-router'
import { NotebookPenIcon, NotebookTextIcon } from 'lucide-react'

import { thesisFactsQuery } from '@/data/queries/thesis'
import { useThesesIfAny } from '@/data/storage/theses'
import type { Stock } from '@/lib/schemas/market-data'
import { judge } from '@/lib/thesis/conditions'
import { Button } from '@/ui-lib/primitives/button'

/** Opens the form for a thesis over the page of the stock, or says how the one there is doing. */
export function ThesisButton({ stock: { symbol } }: { stock: Stock }) {
  const { hasThesis, broken, text } = useThesisState(symbol)
  // Both are links, so the focus has a place to return to after saving
  const target = hasThesis
    ? linkOptions({ to: '/theses', search: { stock: symbol } })
    : linkOptions({
        to: '/stocks/$symbol',
        params: { symbol },
        search: { form: 'thesis' },
        ...overlay,
      })
  return (
    <Button asChild variant="outline" size="lg">
      <Link {...target}>
        <NotebookPenIcon className={broken > 0 ? 'text-warning' : undefined} />
        {text}
      </Link>
    </Button>
  )
}

/** The same for a row of the watchlist, over the list. */
export function ThesisIconButton({ stock: { symbol, name } }: { stock: Stock }) {
  const { hasThesis, broken, text } = useThesisState(symbol)
  const target = hasThesis
    ? linkOptions({ to: '/theses', search: { stock: symbol } })
    : linkOptions({ to: '/watchlist', search: { thesis: symbol }, ...overlay })
  // Another shape once there is one, not only another colour
  const Icon = hasThesis ? NotebookTextIcon : NotebookPenIcon
  return (
    <Button asChild variant="ghost" size="icon">
      <Link {...target} aria-label={`${text}: ${name}`} title={text}>
        <Icon className={broken > 0 ? 'text-warning' : hasThesis ? 'text-primary' : undefined} />
      </Link>
    </Button>
  )
}

const overlay = { state: { isModal: true }, resetScroll: false } as const

function useThesisState(symbol: string) {
  const thesis = useThesesIfAny().find((item) => item.symbol === symbol)
  const { data: facts } = useQuery({ ...thesisFactsQuery(symbol), enabled: thesis !== undefined })
  const broken =
    thesis && facts
      ? thesis.conditions.filter(
          (condition) => judge(condition, facts, thesis.startedAt).status === 'broken',
        ).length
      : 0
  const text = !thesis ? 'Start a thesis' : broken > 0 ? `Thesis: ${broken} broken` : 'Your thesis'
  return { hasThesis: thesis !== undefined, broken, text }
}
