import type { ReactNode } from 'react'

import { explain, type TermId } from '@/lib/glossary'
import { HelpTip } from '@/ui-lib/common/help-tip'
import { cn } from '@/ui-lib/utils'

import { tileSize } from './layout'

/** One figure with its name and a short note. Goes in a `dl`. */
export function Tile({
  label,
  term,
  value,
  note,
  className,
}: {
  label: string
  /** Its entry in the glossary, unless something beside the tiles explains it */
  term?: TermId
  value: string
  note?: ReactNode
  /** Colour of the value */
  className?: string
}) {
  return (
    <div className={cn('grid content-start gap-1 rounded-lg border bg-inset p-2.5', tileSize)}>
      <dt className="flex items-center gap-1 text-2xs text-muted-foreground">
        {label}
        {term && <HelpTip terms={explain(term)} />}
      </dt>
      <dd className={cn('font-mono text-xs font-semibold', className)}>{value}</dd>
      {note && <dd className="font-mono text-2xs text-muted-foreground">{note}</dd>}
    </div>
  )
}
