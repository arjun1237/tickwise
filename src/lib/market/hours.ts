import type { Market } from '@/lib/schemas/market-data'

import { earlyCloses, holidays } from './holidays'
import {
  latestSession,
  marketDate,
  marketStatus,
  nextSession,
  sessionOn,
  tradingDaysBetween,
  type MarketStatus,
  type Session,
} from './sessions'

export interface MarketHours extends MarketStatus {
  /** The session in progress, or the next one if the market is closed. */
  session: Session
  isWeekend: boolean
  /** The next one after today. Null if the exchange hasn't published it yet. */
  nextHoliday: { date: string; name: string } | null
  /** The next session that ends early, unless a holiday comes first. */
  earlyClose: Session | null
}

/** Everything the market clock tells about one market. */
export function marketHours(now: number, market: Market): MarketHours {
  const status = marketStatus(now, market)
  const session = status.isOpen ? latestSession(now, market) : nextSession(now, market)
  const today = marketDate(now, market)
  const holiday = Object.entries(holidays[market]).find(([date]) => date > today)
  // Dates in this format sort like text
  const early = Object.keys(earlyCloses[market]).find((date) => date >= session.date)
  const isNear = early && (early === session.date || !holiday || early < holiday[0])
  return {
    ...status,
    session,
    isWeekend: [0, 6].includes(new Date(today).getUTCDay()),
    nextHoliday: holiday ? { date: holiday[0], name: holiday[1] } : null,
    earlyClose: isNear ? sessionOn(early, market) : null,
  }
}

/** The parts of a stretch of time in which a market trades. */
export function openBetween(start: number, end: number, market: Market) {
  return tradingDaysBetween(marketDate(start, market), marketDate(end, market), market)
    .map((date) => sessionOn(date, market))
    .filter(({ open, close }) => close > start && open < end)
    .map(({ open, close }) => ({ from: Math.max(open, start), to: Math.min(close, end) }))
}

/** How far ahead a change of the clocks is worth a mention. */
const NOTICE = 14 * 86_400_000

/**
 * The first session soon that opens at another time of day for the user, because the clocks change
 * there or in the market. `timeOfDay` tells the time where the user is.
 */
export function nextShift(
  { date, open }: Session,
  market: Market,
  timeOfDay: (time: number) => string,
): Session | null {
  return (
    tradingDaysBetween(date, marketDate(open + NOTICE, market), market)
      .map((day) => sessionOn(day, market))
      .find((session) => timeOfDay(session.open) !== timeOfDay(open)) ?? null
  )
}
