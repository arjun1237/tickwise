import { cn } from 'cn'
import { ChevronDownIcon, ChevronUpIcon } from 'lucide-react'
import type { ReactNode } from 'react'

/** A table heading that sorts its column when it is clicked. */
export function SortHeading({
  text,
  help,
  sorted,
  className,
  onSort,
}: {
  text: string
  /** A help button beside the text */
  help?: ReactNode
  sorted: 'ascending' | 'descending' | 'none'
  className?: string
  onSort: () => void
}) {
  const Icon = sorted === 'ascending' ? ChevronUpIcon : ChevronDownIcon
  return (
    <th scope="col" aria-sort={sorted} className={cn('font-medium', className)}>
      <span className="inline-flex items-center gap-1">
        <button
          type="button"
          onClick={onSort}
          title="Sort"
          className="group inline-flex items-center gap-0.5 rounded-sm outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
        >
          {text}
          <Icon
            aria-hidden
            className={cn(
              'size-3.5',
              sorted === 'none' ? 'opacity-40 group-hover:opacity-100' : 'text-primary',
            )}
          />
        </button>
        {help}
      </span>
    </th>
  )
}
