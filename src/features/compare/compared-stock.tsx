import { Link } from '@tanstack/react-router'

import { direction, formatGrowth } from '@/lib/format/numbers'
import { parseSymbol } from '@/lib/market/symbols'
import { cn } from '@/ui-lib/utils'

import { slotColour, type ComparedStock } from './compared'

/** The line that stands for a stock in the chart. */
export function LineKey({ slot }: { slot: number }) {
  return (
    <span
      aria-hidden
      className="inline-block h-1 w-3.5 shrink-0 rounded-full"
      style={{ background: slotColour(slot) }}
    />
  )
}

/** A stock's ticker with its line, linked to its page. */
export function StockLink({ compared: { stock, slot } }: { compared: ComparedStock }) {
  return (
    <Link
      to="/stocks/$symbol"
      params={{ symbol: stock.symbol }}
      title={stock.name}
      className="inline-flex items-center gap-1.5 rounded-sm font-semibold text-foreground outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
    >
      <LineKey slot={slot} />
      {parseSymbol(stock.symbol).ticker}
    </Link>
  )
}

const colour = { up: 'text-up', down: 'text-down', flat: 'text-muted-foreground' }

/** A change over months or years. Its colour follows the rounded figure. */
export function Growth({ ratio }: { ratio: number }) {
  return (
    <span className={cn('font-mono', colour[direction(Math.round(ratio * 1000) / 1000)])}>
      {formatGrowth(ratio)}
    </span>
  )
}
