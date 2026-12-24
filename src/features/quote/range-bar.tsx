import { formatPrice } from '@/lib/format/numbers'
import { rangePosition } from '@/lib/market/ranges'
import type { Market } from '@/lib/schemas/market-data'
import { Skeleton } from '@/ui-lib/primitives/skeleton'

interface RangeBarProps {
  label: string
  price: number
  low: number
  high: number
  market: Market
}

/** A low and a high, with a mark where the price is between them. */
export function RangeBar({ label, price, low, high, market }: RangeBarProps) {
  return (
    <div className="grid h-14 content-between text-xs text-muted-foreground">
      <p>{label}</p>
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
