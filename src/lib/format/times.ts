import { isIntraday } from '@/lib/market/candles'
import { markets } from '@/lib/market/markets'
import type { Market, Timeframe } from '@/lib/schemas/market-data'

// Times on charts are the market's own, wherever the user is
const formats = (timeZone: string) => {
  const format = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat('en-GB', { timeZone, ...options })
  return {
    year: format({ year: 'numeric' }),
    month: format({ month: 'short' }),
    day: format({ day: 'numeric' }),
    time: format({ hour: '2-digit', minute: '2-digit' }),
    exactTime: format({ hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    date: format({ day: 'numeric', month: 'short', year: 'numeric' }),
    monthOfYear: format({ month: 'short', year: 'numeric' }),
  }
}
const formatters = {
  IN: formats(markets.IN.timeZone),
  US: formats(markets.US.timeZone),
  // For dates without a time
  UTC: formats('UTC'),
}

// Dates without a time are the same everywhere
const months = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'UTC',
  month: 'short',
  year: 'numeric',
})

/** What a label on a time axis marks the start of. */
export type AxisUnit = 'year' | 'month' | 'day' | 'time'

/** A short label for a time axis: `2026`, `Dec`, `23` or `09:15`. */
export const formatAxisTime = (time: number, unit: AxisUnit, zone: Market | 'UTC') =>
  formatters[zone][unit].format(time)

/** A date given as midnight UTC: `23 Dec 2026`. */
export const formatDate = (date: number) => formatters.UTC.date.format(date)

/** The financial year that ends on a `YYYY-MM-DD` date: `FY26`. */
export const formatFinancialYear = (endDate: string) => `FY${endDate.slice(2, 4)}`

/** The month of a `YYYY-MM-DD` date: `Jun 2026`. */
export const formatMonth = (date: string) => months.format(Date.parse(date))

/** When a price is from: `23 Dec 2026, 11:42:05 IST`. */
export function formatQuoteTime(time: number, market: Market) {
  const { date, exactTime } = formatters[market]
  return `${date.format(time)}, ${exactTime.format(time)} ${markets[market].zoneLabel}`
}

/** When a story came out, to the minute: `23 Dec 2026, 11:42 IST`. */
export const formatStoryTime = (time: number, market: Market) =>
  `${formatters[market].date.format(time)}, ${formatters[market].time.format(time)} ${markets[market].zoneLabel}`

/** When a candle is from: `23 Dec 2026, 09:15 IST`, `23 Dec 2026` or `Dec 2026`. */
export function formatCandleTime(time: number, timeframe: Timeframe, market: Market) {
  const { date, time: clock, monthOfYear } = formatters[market]
  if (timeframe === '1M') return monthOfYear.format(time)
  if (timeframe === '1W') return `Week from ${date.format(time)}`
  if (!isIntraday(timeframe)) return date.format(time)
  return `${date.format(time)}, ${clock.format(time)} ${markets[market].zoneLabel}`
}
