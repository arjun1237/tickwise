import { direction, formatGrowth, formatPrice } from '@/lib/format/numbers'
import { explain, type TermId } from '@/lib/glossary'
import { rangePosition } from '@/lib/market/ranges'
import type { Market } from '@/lib/schemas/market-data'
import { HelpTip } from '@/ui-lib/common/help-tip'
import { Skeleton } from '@/ui-lib/primitives/skeleton'
import { cn } from '@/ui-lib/utils'

import { arrow, colour } from './layout'

interface RangeBarProps {
  label: string
  /** Its entry in the glossary */
  term: TermId
  price: number
  low: number
  high: number
  market: Market
  /** From the start of the period until now, as a ratio. Null if that isn't known. */
  change: number | null
  /** What the change is measured over, such as "since open" */
  since: string
  /** Only reads `since` out, for when the label says it already */
  hideSince?: boolean
}

/** A low and a high, with a mark where the price is between them. */
export function RangeBar({
  label,
  term,
  price,
  low,
  high,
  market,
  change,
  since,
  hideSince,
}: RangeBarProps) {
  // As coarse as the number shown, so that 0.0% has no arrow
  const way = change === null ? 'flat' : direction(Math.round(change * 1000) / 1000)
  return (
    <div className="grid h-14 content-between text-xs text-muted-foreground">
      <div className="flex items-center gap-1">
        <p className="whitespace-nowrap">{label}</p>
        <HelpTip terms={explain(term)} />
        {change !== null && (
          <p className="ml-auto whitespace-nowrap">
            <span className={cn('font-mono font-semibold', colour[way])}>
              <span aria-hidden>{arrow[way]}</span>
              {formatGrowth(change)}
            </span>{' '}
            <span className={hideSince ? 'sr-only' : 'text-2xs'}>{since}</span>
          </p>
        )}
      </div>
      <div aria-hidden className="relative h-1 rounded-full bg-border">
        <span
          className="absolute -top-1 h-3 w-[3px] -translate-x-1/2 rounded-full bg-foreground"
          style={{ left: `${rangePosition(price, low, high) * 100}%` }}
        />
      </div>
      <p className="flex justify-between gap-2 font-mono text-secondary-foreground">
        <span>
          <span className="sr-only">Low </span>
          {formatPrice(low, market)}
        </span>
        <span>
          <span className="sr-only">High </span>
          {formatPrice(high, market)}
        </span>
      </p>
    </div>
  )
}

export function RangeBarSkeleton() {
  return <Skeleton className="h-14" />
}
