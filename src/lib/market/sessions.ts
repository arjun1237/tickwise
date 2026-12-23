import type { Market } from '@/lib/schemas/market-data'

// Regular trading hours in local time. Holidays come with the market layer (Phase 1, step 5).
const hours = {
  IN: { timeZone: 'Asia/Kolkata', open: '09:15', close: '15:30' },
  US: { timeZone: 'America/New_York', open: '09:30', close: '16:00' },
} as const satisfies Record<Market, { timeZone: string; open: string; close: string }>

export interface Session {
  /** Local calendar date, `YYYY-MM-DD`. */
  date: string
  open: number
  close: number
}

const DAY = 86_400_000

const formatter = (timeZone: string) =>
  new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
  })
const formatters = { IN: formatter(hours.IN.timeZone), US: formatter(hours.US.timeZone) }

/** The market's wall-clock time, written as if it were UTC. */
function toLocal(time: number, market: Market) {
  const parts = Object.fromEntries(
    formatters[market].formatToParts(time).map(({ type, value }) => [type, Number(value)]),
  ) as Record<'year' | 'month' | 'day' | 'hour' | 'minute' | 'second', number>
  return Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second)
}

/** The calendar date in the market's own time zone, `YYYY-MM-DD`. */
export function marketDate(time: number, market: Market) {
  return new Date(toLocal(time, market)).toISOString().slice(0, 10)
}

export function sessionOn(date: string, market: Market): Session {
  const toUtc = (clock: string) => {
    const local = Date.parse(`${date}T${clock}:00Z`)
    // Safe around daylight saving: clocks change at night, never near trading hours
    return local - (toLocal(local, market) - local)
  }
  return { date, open: toUtc(hours[market].open), close: toUtc(hours[market].close) }
}

/** Weekdays from one `YYYY-MM-DD` date to another, both included. */
export function weekdaysBetween(from: string, to: string) {
  const dates: string[] = []
  for (let day = Date.parse(from); day <= Date.parse(to); day += DAY) {
    const weekday = new Date(day).getUTCDay()
    if (weekday !== 0 && weekday !== 6) dates.push(new Date(day).toISOString().slice(0, 10))
  }
  return dates
}

/** The session in progress, or the last one to have opened. */
export function latestSession(now: number, market: Market): Session {
  const today = Date.parse(marketDate(now, market))
  const recent = weekdaysBetween(
    new Date(today - 4 * DAY).toISOString().slice(0, 10),
    new Date(today).toISOString().slice(0, 10),
  )
  const session = recent.map((date) => sessionOn(date, market)).findLast(({ open }) => open <= now)
  if (!session) throw new Error('No session found in the last four days')
  return session
}
