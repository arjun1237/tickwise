import type { Market } from '@/lib/schemas/market-data'

import { earlyCloses, holidays } from './holidays'
import { markets } from './markets'

export interface Session {
  /** Local calendar date, `YYYY-MM-DD`. */
  date: string
  open: number
  close: number
}

const DAY = 86_400_000
/** Longer than any run of days without trading. */
const LONGEST_BREAK = 10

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
const formatters = { IN: formatter(markets.IN.timeZone), US: formatter(markets.US.timeZone) }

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

const addDays = (date: string, days: number) =>
  new Date(Date.parse(date) + days * DAY).toISOString().slice(0, 10)

function isTradingDay(date: string, market: Market) {
  const weekday = new Date(date).getUTCDay()
  return weekday !== 0 && weekday !== 6 && !(date in holidays[market])
}

/** Trading days from one `YYYY-MM-DD` date to another, both included. */
export function tradingDaysBetween(from: string, to: string, market: Market) {
  const dates: string[] = []
  for (let date = from; date <= to; date = addDays(date, 1)) {
    if (isTradingDay(date, market)) dates.push(date)
  }
  return dates
}

/** Trading hours on a trading day. */
export function sessionOn(date: string, market: Market): Session {
  const toUtc = (clock: string) => {
    const local = Date.parse(`${date}T${clock}:00Z`)
    // Safe around daylight saving: clocks change at night, never near trading hours
    return local - (toLocal(local, market) - local)
  }
  const { open, close } = markets[market]
  return { date, open: toUtc(open), close: toUtc(earlyCloses[market][date] ?? close) }
}

/** The session in progress, or the last one to have opened. */
export function latestSession(now: number, market: Market): Session {
  const today = marketDate(now, market)
  const session = tradingDaysBetween(addDays(today, -LONGEST_BREAK), today, market)
    .map((date) => sessionOn(date, market))
    .findLast(({ open }) => open <= now)
  if (!session) throw new Error(`No session in the ${LONGEST_BREAK} days before ${today}`)
  return session
}

/** The first session to open after `now`. */
export function nextSession(now: number, market: Market): Session {
  const today = marketDate(now, market)
  const session = tradingDaysBetween(today, addDays(today, LONGEST_BREAK), market)
    .map((date) => sessionOn(date, market))
    .find(({ open }) => open > now)
  if (!session) throw new Error(`No session in the ${LONGEST_BREAK} days after ${today}`)
  return session
}

export interface MarketStatus {
  isOpen: boolean
  /** When it next closes, or opens if it is closed now. */
  changesAt: number
  /** Name of today's holiday, if the market is closed for one. */
  holiday?: string
}

export function marketStatus(now: number, market: Market): MarketStatus {
  const { close } = latestSession(now, market)
  if (now < close) return { isOpen: true, changesAt: close }
  return {
    isOpen: false,
    changesAt: nextSession(now, market).open,
    holiday: holidays[market][marketDate(now, market)],
  }
}
