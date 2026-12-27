import type { Market } from '@/lib/schemas/market-data'

import type { MarketHours } from './hours'
import { markets } from './markets'
import type { Session } from './sessions'

/** Formats for a time zone, or for the one of the user's device. */
const formats = (timeZone?: string) => ({
  day: new Intl.DateTimeFormat('en-GB', {
    timeZone,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }),
  weekday: new Intl.DateTimeFormat('en-GB', { timeZone, weekday: 'short' }),
  time: new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit' }),
})
const formatters = { IN: formats(markets.IN.timeZone), US: formats(markets.US.timeZone) }
const utc = formats('UTC')

const MINUTE = 60_000

/** How long something still takes: `45 min`, `2 h 15 min` or `1 day 4 h`. */
export function formatWait(duration: number) {
  const minutes = Math.max(1, Math.ceil(duration / MINUTE))
  const hours = Math.floor(minutes / 60)
  const days = Math.floor(hours / 24)
  const parts =
    days > 0
      ? [`${days} ${days === 1 ? 'day' : 'days'}`, hours % 24 && `${hours % 24} h`]
      : [hours && `${hours} h`, minutes % 60 && `${minutes % 60} min`]
  return parts.filter(Boolean).join(' ')
}

/** `Closes in 2 h 15 min`, or `Closed for Christmas. Opens in 2 days 22 h` */
export function describeWait({ isOpen, changesAt, holiday, isWeekend }: MarketHours, now: number) {
  const wait = formatWait(changesAt - now)
  if (isOpen) return `Closes in ${wait}`
  const reason = holiday ?? (isWeekend ? 'the weekend' : null)
  return `${reason ? `Closed for ${reason}. ` : ''}Opens in ${wait}`
}

/** Hours of a session on the market's clock: `Mon 28 Dec, 09:15–15:30 IST`. */
export function describeSession({ open, close }: Session, market: Market) {
  const { day, time } = formatters[market]
  return `${plain(day, open)}, ${time.format(open)}–${time.format(close)} ${markets[market].zoneLabel}`
}

/**
 * The same hours where the user is: `Mon 20:00 – Tue 02:30`. Null if the clocks there show the
 * same time as in the market.
 */
export function describeForUser({ open, close }: Session, market: Market, timeZone?: string) {
  const user = formats(timeZone)
  const of = ({ weekday, time }: typeof user, at: number) =>
    `${weekday.format(at)} ${time.format(at)}`
  if (of(user, open) === of(formatters[market], open)) return null
  const isSameDay = user.day.format(open) === user.day.format(close)
  return isSameDay
    ? `${of(user, open)}–${user.time.format(close)}`
    : `${of(user, open)} – ${of(user, close)}`
}

/** A `YYYY-MM-DD` date: `Fri 1 Jan`. */
export const describeDay = (date: string) => plain(utc.day, Date.parse(date))

/** Time on the clock of the user: `20:00`. */
export const userTime = (time: number, timeZone?: string) => formats(timeZone).time.format(time)

/** Day on the calendar of the user: `Mon 15 Mar`. */
export const userDay = (time: number, timeZone?: string) => plain(formats(timeZone).day, time)

/** Without the comma that some browsers put after the weekday */
const plain = (format: Intl.DateTimeFormat, time: number) => format.format(time).replace(',', '')
