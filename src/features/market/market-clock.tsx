import { useSyncExternalStore } from 'react'

import { describeMarket } from '@/lib/market/clock'
import type { Market } from '@/lib/schemas/market-data'
import { cn } from '@/ui-lib/utils'

const MINUTE = 60_000

function everySecond(onChange: () => void) {
  const timer = setInterval(onChange, 1_000)
  return () => clearInterval(timer)
}

// Checked every second, but it only renders again when the minute changes
const currentMinute = () => Math.floor(Date.now() / MINUTE) * MINUTE

/** Whether the market is trading now and when that changes. */
export function MarketClock({ market }: { market: Market }) {
  const { isOpen, status, holiday, next } = describeMarket(
    useSyncExternalStore(everySecond, currentMinute),
    market,
  )
  return (
    <p
      title={`${status}${holiday ? ` for ${holiday}` : ''} · ${next}`}
      className="flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs whitespace-nowrap text-muted-foreground"
    >
      <span
        aria-hidden
        className={cn(
          'size-[7px] shrink-0 rounded-full',
          isOpen ? 'bg-up' : 'border border-muted-foreground',
        )}
      />
      {status}
      {/* Can be long, so it only shows where there is room. The title always has it. */}
      {holiday && <span className="hidden xl:inline">for {holiday}</span>}
      <span className="hidden md:inline">· {next}</span>
    </p>
  )
}
