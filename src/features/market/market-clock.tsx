import { ChevronDownIcon } from 'lucide-react'
import { useSyncExternalStore } from 'react'

import { describeMarket } from '@/lib/market/clock'
import type { Market } from '@/lib/schemas/market-data'
import { Popover, PopoverContent, PopoverTrigger } from '@/ui-lib/primitives/popover'

import { HoursPanel } from './hours-panel'
import { OpenDot } from './open-dot'

const MINUTE = 60_000

function everySecond(onChange: () => void) {
  const timer = setInterval(onChange, 1_000)
  return () => clearInterval(timer)
}

// Checked every second, but it only renders again when the minute changes
const currentMinute = () => Math.floor(Date.now() / MINUTE) * MINUTE

/** Whether the market is trading now and when that changes. Opens the hours of both markets. */
export function MarketClock({ market }: { market: Market }) {
  const now = useSyncExternalStore(everySecond, currentMinute)
  const { isOpen, status, holiday, next } = describeMarket(now, market)
  return (
    <Popover>
      <PopoverTrigger className="flex min-h-8 shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 text-xs whitespace-nowrap text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring aria-expanded:text-foreground">
        <OpenDot isOpen={isOpen} />
        <span>
          {status}
          {/* Can be long, so it only shows where there is room. The popover always has it. */}
          {holiday && <span className="hidden xl:inline"> for {holiday}</span>}
          <span className="hidden md:inline"> · {next}</span>
          <span className="sr-only">. Show the trading hours</span>
        </span>
        <ChevronDownIcon aria-hidden className="size-3.5 shrink-0" />
      </PopoverTrigger>
      <PopoverContent
        align="end"
        collisionPadding={8}
        aria-label="Trading hours"
        className="max-h-(--radix-popover-content-available-height) w-96 max-w-(--radix-popover-content-available-width) gap-4 overflow-y-auto p-4"
      >
        <HoursPanel now={now} />
      </PopoverContent>
    </Popover>
  )
}
