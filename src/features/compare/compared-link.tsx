import { Link } from '@tanstack/react-router'

import { direction, formatGrowth } from '@/lib/format/numbers'
import { pageOf } from '@/lib/market/instruments'
import { parseSymbol } from '@/lib/market/symbols'
import { cn } from '@/ui-lib/utils'

import { slotColour, type Compared } from './compared'

/** The line that stands for a stock or an ETF in the chart. */
export function LineKey({ slot }: { slot: number }) {
  return (
    <span
      aria-hidden
      className="inline-block h-1 w-3.5 shrink-0 rounded-full"
      style={{ background: slotColour(slot) }}
    />
  )
}

/** A ticker with its line, linked to the page of the stock or ETF. */
export function InstrumentLink({ compared: { instrument, slot } }: { compared: Compared }) {
  return (
    <Link
      {...pageOf(instrument)}
      title={instrument.name}
      className="inline-flex items-center gap-1.5 rounded-sm font-semibold text-foreground outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
    >
      <LineKey slot={slot} />
      {parseSymbol(instrument.symbol).ticker}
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
