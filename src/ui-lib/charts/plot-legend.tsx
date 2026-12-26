import type { Term } from '@/lib/glossary'
import { HelpTip } from '@/ui-lib/common/help-tip'

/** Names, colours and values of the lines in a chart. */
export function PlotLegend({
  items,
}: {
  items: {
    id: string
    name: string
    colour: string
    dashed?: boolean
    value: string
    terms: Term[]
  }[]
}) {
  return (
    <dl className="flex flex-wrap gap-x-4 gap-y-0.5">
      {items.map(({ id, name, colour, dashed, value, terms }) => (
        <div key={id} className="flex items-center gap-1.5">
          <dt className="flex items-center gap-1.5 text-secondary-foreground">
            <span
              aria-hidden
              className="w-3.5 border-t-2"
              style={{ borderColor: colour, borderStyle: dashed ? 'dashed' : 'solid' }}
            />
            {name}
          </dt>
          <dd className="flex items-center gap-1.5 font-mono">
            {value}
            <HelpTip terms={terms} />
          </dd>
        </div>
      ))}
    </dl>
  )
}
