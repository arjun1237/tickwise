import type { Market } from '@/lib/schemas/market-data'

import { markets } from './markets'
import { marketDate, marketStatus } from './sessions'

const formats = (timeZone: string) => ({
  time: new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit' }),
  weekday: new Intl.DateTimeFormat('en-GB', { timeZone, weekday: 'short' }),
})
const formatters = { IN: formats(markets.IN.timeZone), US: formats(markets.US.timeZone) }

/** The market clock in words: `NSE open`, `closes 15:30 IST`. Times are the market's own. */
export function describeMarket(now: number, market: Market) {
  const { isOpen, changesAt, holiday } = marketStatus(now, market)
  const { exchange, zoneLabel } = markets[market]
  const { time, weekday } = formatters[market]

  const isToday = marketDate(now, market) === marketDate(changesAt, market)
  const day = isToday ? '' : `${weekday.format(changesAt)} `
  return {
    isOpen,
    status: `${exchange} ${isOpen ? 'open' : 'closed'}`,
    holiday,
    next: `${isOpen ? 'closes' : 'opens'} ${day}${time.format(changesAt)} ${zoneLabel}`,
  }
}
