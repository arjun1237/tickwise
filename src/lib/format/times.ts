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
    date: format({ day: 'numeric', month: 'short', year: 'numeric' }),
    monthOfYear: format({ month: 'short', year: 'numeric' }),
  }
}
const formatters = { IN: formats(markets.IN.timeZone), US: formats(markets.US.timeZone) }

/** What a label on a time axis marks the start of. */
export type AxisUnit = 'year' | 'month' | 'day' | 'time'

/** A short label for a time axis: `2026`, `Dec`, `23` or `09:15`. */
export const formatAxisTime = (time: number, unit: AxisUnit, market: Market) =>
  formatters[market][unit].format(time)

/** When a candle is from: `23 Dec 2026, 09:15 IST`, `23 Dec 2026` or `Dec 2026`. */
export function formatCandleTime(time: number, timeframe: Timeframe, market: Market) {
  const { date, time: clock, monthOfYear } = formatters[market]
  if (timeframe === '1M') return monthOfYear.format(time)
  if (timeframe === '1W') return `Week from ${date.format(time)}`
  if (!isIntraday(timeframe)) return date.format(time)
  return `${date.format(time)}, ${clock.format(time)} ${markets[market].zoneLabel}`
}
