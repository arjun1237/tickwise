import { useQuery } from '@tanstack/react-query'
import { Link, linkOptions } from '@tanstack/react-router'
import { NotebookPenIcon, NotebookTextIcon } from 'lucide-react'

import { thesisFactsQuery } from '@/data/queries/thesis'
import { useThesesIfAny } from '@/data/storage/theses'
import { judge } from '@/lib/thesis/conditions'
import type { ThesisInstrument } from '@/lib/thesis/thesis'
import { menuItem } from '@/ui-lib/common/menu-item'
import { Button } from '@/ui-lib/primitives/button'

/**
 * Opens the form for a thesis over the page of a stock, an ETF or a trust, or says how the one there is
 * doing. For a `MoreMenu`. The route of that page needs `form` in the address.
 */
export function ThesisButton({ instrument }: { instrument: ThesisInstrument }) {
  const { hasThesis, broken, text } = useThesisState(instrument)
  // Both are links, so the focus has a place to return to after saving
  const target = hasThesis
    ? linkOptions({ to: '/theses', search: { stock: instrument.symbol } })
    : linkOptions({ to: '.', search: { form: 'thesis' }, ...overlay })
  return (
    <Button asChild {...menuItem}>
      <Link {...target}>
        <NotebookPenIcon className={broken > 0 ? 'text-warning' : undefined} />
        {text}
      </Link>
    </Button>
  )
}

/** The same for a row of the watchlist, over the list. */
export function ThesisIconButton({ instrument }: { instrument: ThesisInstrument }) {
  const { symbol, name } = instrument
  const { hasThesis, broken, text } = useThesisState(instrument)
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

function useThesisState({ symbol, type }: ThesisInstrument) {
  const thesis = useThesesIfAny().find((item) => item.symbol === symbol)
  const { data: facts } = useQuery({
    ...thesisFactsQuery({ symbol, type }),
    enabled: thesis !== undefined,
  })
  const broken =
    thesis && facts
      ? thesis.conditions.filter(
          (condition) => judge(condition, facts, thesis.startedAt).status === 'broken',
        ).length
      : 0
  const text = !thesis ? 'Start a thesis' : broken > 0 ? `Thesis: ${broken} broken` : 'Your thesis'
  return { hasThesis: thesis !== undefined, broken, text }
}
