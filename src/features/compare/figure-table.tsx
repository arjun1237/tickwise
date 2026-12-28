import { CheckIcon } from 'lucide-react'

import { explain, type TermId } from '@/lib/glossary'
import { usePreferences, type Level } from '@/stores/preferences'
import { HelpTip } from '@/ui-lib/common/help-tip'
import { Skeleton } from '@/ui-lib/primitives/skeleton'
import { cn } from '@/ui-lib/utils'

import type { Compared } from './compared'
import { InstrumentLink } from './compared-link'

export interface FigureRow {
  name: string
  term: TermId
  /** What it says, for beginners */
  help: string
  /** One for each column. Null if there is none. */
  figures: (string | null)[]
  /** The best ones, if the row has any */
  marked?: boolean[]
}

// In rem, because Pro mode shrinks spacing but not text
const rowHeight: Record<Level, number> = { beginner: 3.75, pro: 2.5 }
const HEADING = 3.5

export function FigureTableSkeleton({ count }: { count: number }) {
  const level = usePreferences((state) => state.level)
  return <Skeleton style={{ height: `${HEADING + count * rowHeight[level]}rem` }} />
}

/** Figures in rows, with a column for each stock, ETF or trust. */
export function FigureTable({
  label,
  columns,
  rows,
  markedAs,
}: {
  label: string
  /** The note goes below the ticker */
  columns: { item: Compared; note: string }[]
  rows: FigureRow[]
  /** What a mark means, for screen readers. Only for tables with marks. */
  markedAs?: string
}) {
  const level = usePreferences((state) => state.level)
  return (
    // Focusable, so the keyboard can scroll it sideways on narrow screens. Relative, so the text
    // for screen readers scrolls with it instead of widening the page.
    <div
      role="region"
      aria-label={label}
      tabIndex={0}
      className="relative overflow-x-auto rounded-xl border outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {/* Lines are on the cells: the sticky column would cover those of the rows */}
      <table className="w-full border-separate border-spacing-0 text-sm">
        <thead className="bg-inset">
          <tr style={{ height: `${HEADING}rem` }}>
            <th className="sticky left-0 z-10 bg-inset px-3.5 text-left text-xs font-medium text-muted-foreground">
              Figure
            </th>
            {columns.map(({ item, note }) => (
              <th key={item.instrument.symbol} className="px-3.5 text-right whitespace-nowrap">
                <InstrumentLink compared={item} />
                <span className="block text-2xs font-normal text-muted-foreground">{note}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="[&_td]:border-t [&_th]:border-t">
          {rows.map(({ name, term, help, figures, marked }) => (
            <tr key={name} style={{ height: `${rowHeight[level]}rem` }}>
              <th scope="row" className="sticky left-0 z-10 bg-card px-3.5 text-left font-medium">
                <span className="flex items-center gap-1.5 max-sm:w-28 sm:whitespace-nowrap">
                  {name}
                  <HelpTip terms={explain(term)} />
                </span>
                {level === 'beginner' && (
                  <span className="hidden text-xs font-normal text-muted-foreground sm:block">
                    {help}
                  </span>
                )}
              </th>
              {columns.map(({ item }, i) => (
                <td
                  key={item.instrument.symbol}
                  className="px-3.5 text-right font-mono whitespace-nowrap"
                >
                  <Figure text={figures[i] ?? null} mark={(marked?.[i] && markedAs) || null} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Figure({ text, mark }: { text: string | null; mark: string | null }) {
  if (text === null) {
    return (
      <span className="text-muted-foreground">
        <span aria-hidden>–</span>
        <span className="sr-only">Not available</span>
      </span>
    )
  }
  return (
    <span className={cn('inline-flex items-center gap-1', mark && 'font-semibold')}>
      {mark && (
        <>
          <CheckIcon aria-hidden className="size-3.5 text-up" />
          <span className="sr-only">{mark}: </span>
        </>
      )}
      {text}
    </span>
  )
}
