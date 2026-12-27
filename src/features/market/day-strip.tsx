import { openBetween } from '@/lib/market/hours'
import { userTime } from '@/lib/market/hours-words'
import { markets } from '@/lib/market/markets'
import type { Market } from '@/lib/schemas/market-data'
import { cn } from '@/ui-lib/utils'

const HOURS = [0, 6, 12, 18, 24]

/** An hour of the user's day. 24 is the midnight at its end, also when the clocks change. */
const hourOf = (now: number, hour: number) => new Date(now).setHours(hour, 0, 0, 0)

/** Today from midnight to midnight where the user is, with the hours in which each market trades. */
export function DayStrip({ now }: { now: number }) {
  const start = hourOf(now, 0)
  const end = hourOf(now, 24)
  const place = (time: number) => `${((time - start) / (end - start)) * 100}%`
  return (
    <figure className="grid gap-1.5 text-xs">
      <figcaption className="text-muted-foreground">Today, in your time</figcaption>
      <div className="relative grid gap-1.5">
        {(['IN', 'US'] as const).map((market) => (
          <Track
            key={market}
            market={market}
            parts={openBetween(start, end, market)}
            isAfternoon={now > (start + end) / 2}
            now={now}
            place={place}
          />
        ))}
        <div aria-hidden className="relative ml-12 h-4 font-mono text-2xs text-muted-foreground">
          {HOURS.map((hour) => (
            <span
              key={hour}
              style={{ left: place(hourOf(now, hour)) }}
              className={cn(
                'absolute',
                hour === 24 ? '-translate-x-full' : hour > 0 && '-translate-x-1/2',
              )}
            >
              {String(hour).padStart(2, '0')}
            </span>
          ))}
        </div>
        <div aria-hidden className="pointer-events-none absolute inset-y-0 right-0 left-12">
          <span
            style={{ left: place(now) }}
            className="absolute top-0 bottom-4 w-0.5 -translate-x-1/2 rounded-full bg-foreground"
          />
        </div>
      </div>
    </figure>
  )
}

function Track({
  market,
  parts,
  isAfternoon,
  now,
  place,
}: {
  market: Market
  parts: { from: number; to: number }[]
  /** Moves the text out of the way of the line that marks the time now */
  isAfternoon: boolean
  now: number
  place: (time: number) => string
}) {
  const { exchange } = markets[market]
  const words = parts.map(({ from, to }) => `${userTime(from)} to ${userTime(to)}`).join(' and ')
  return (
    <div className="flex items-center">
      <span aria-hidden className="w-12 shrink-0">
        {exchange}
      </span>
      <div
        role="img"
        aria-label={`${exchange}: ${words ? `open ${words}` : 'closed all day'}`}
        className="relative h-5 flex-1 overflow-hidden rounded-sm border bg-inset"
      >
        {parts.map(({ from, to }) => (
          <span
            key={from}
            style={{ left: place(from), right: `calc(100% - ${place(to)})` }}
            className={cn(
              'absolute inset-y-0 rounded-xs bg-primary',
              // The session in progress stands out
              !(from <= now && now < to) && 'opacity-60',
            )}
          />
        ))}
        {parts.length === 0 && (
          <span
            className={cn(
              'absolute inset-0 flex items-center px-2 text-2xs text-muted-foreground',
              !isAfternoon && 'justify-end',
            )}
          >
            Closed all day
          </span>
        )}
      </div>
    </div>
  )
}
