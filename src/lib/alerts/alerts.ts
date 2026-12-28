import type { CoveredInstrument, SavedInstrument } from '@/lib/market/instruments'
import { latestSession, tradingDaysBetween, marketDate } from '@/lib/market/sessions'
import { symbolPattern } from '@/lib/market/symbols'
import type { Candle, Market, Quote, Timeframe } from '@/lib/schemas/market-data'

// There is no server, so nothing is checked while Tickwise is closed. When it opens again, the
// candles since the last time tell whether an alert was reached in between, and when.

/** The first moment an alert came true. */
export interface Hit {
  /** On the market's clock */
  at: number
  price: number
}

interface AlertBase extends SavedInstrument {
  id: string
  note?: string
  createdAt: number
  /** Only prices from here on count. On the market's clock, like the times of quotes. */
  from: number
  /** The price when it was set */
  price: number
  reached?: Hit
  /** Whether the user has looked at it since it was reached */
  isSeen?: boolean
}

export type Alert = AlertBase &
  (
    | { kind: 'price'; level: number; way: 'up' | 'down' }
    /** At least this far from the previous close, up or down, as a ratio */
    | { kind: 'move'; limit: number }
  )

export type AlertWish = { kind: 'price'; level: number } | { kind: 'move'; limit: number }

const DAY = 86_400_000
/** A forgotten alert would otherwise ring years later, when its reason is long gone. */
export const LIFETIME = 365 * DAY

export const expiresAt = ({ from }: Pick<Alert, 'from'>) => from + LIFETIME

const moveOf = (price: number, previousClose: number) => Math.abs(price / previousClose - 1)

/** Setting the same alert again replaces the old one. */
const idOf = (symbol: string, wish: AlertWish) =>
  `${symbol}|${wish.kind}|${wish.kind === 'price' ? wish.level : wish.limit}`

/** Reads the id of an alert from an address, or undefined if it can't be one. */
export const toAlertId = (value: unknown) =>
  typeof value === 'string' && symbolPattern.test(symbolOfId(value)) ? value : undefined

/** What an alert is for, from its id. */
export const symbolOfId = (id: string) => id.split('|')[0]!

/** Whether an alert already waits for this, so that only its note can differ. */
export const isSameWish = (alert: Alert, wish: AlertWish) => alert.id === idOf(alert.symbol, wish)

/** Turns a wish into an alert, or null if the price is already at that level. */
export function createAlert(
  wish: AlertWish,
  quote: Quote,
  { market, type }: Pick<CoveredInstrument, 'market' | 'type'>,
  now: number,
  note?: string,
): Alert | null {
  const base = {
    id: idOf(quote.symbol, wish),
    symbol: quote.symbol,
    type,
    createdAt: now,
    from: quote.time,
    price: quote.price,
    ...(note && { note }),
  }
  if (wish.kind === 'price') {
    if (wish.level === quote.price) return null
    return { ...base, ...wish, way: wish.level > quote.price ? 'up' : 'down' }
  }
  return {
    ...base,
    ...wish,
    // Today's move is no news any more, so it starts with the next trading day
    from: hasMovedToday(wish.limit, quote) ? latestSession(quote.time, market).close : quote.time,
  }
}

/** Whether today already had a move this big. */
export const hasMovedToday = (limit: number, { high, low, previousClose }: Quote) =>
  Math.max(moveOf(high, previousClose), moveOf(low, previousClose)) >= limit

/** Whether a live quote makes the alert come true. */
export function hitByQuote(alert: Alert, quote: Quote): Hit | null {
  const { price, time, previousClose } = quote
  if (time < alert.from || time > expiresAt(alert)) return null
  const isHit =
    alert.kind === 'move'
      ? moveOf(price, previousClose) >= alert.limit
      : alert.way === 'up'
        ? price >= alert.level
        : price <= alert.level
  return isHit ? { at: time, price } : null
}

/** No session has a break this long, and every night is longer. */
const NIGHT = 6 * 3_600_000

/**
 * The first candle that makes the alert come true. Expects candles shorter than a day, oldest
 * first, from at least one session before the alert was set.
 */
export function firstHit(alert: Alert, candles: Candle[]): Hit | null {
  const end = expiresAt(alert)
  /** Unknown for the first session, as it can be cut off */
  let previousClose: number | null = null
  for (const [i, { time, open, high, low }] of candles.entries()) {
    const before = candles[i - 1]
    if (before && time - before.time > NIGHT) previousClose = before.close
    // Part of an earlier candle can be from before the alert was set
    if (time < alert.from) continue
    if (time > end) return null
    if (alert.kind === 'price') {
      const { level, way } = alert
      // After a jump over the level, the first price is already past it
      if (way === 'up' && high >= level) return { at: time, price: Math.max(open, level) }
      if (way === 'down' && low <= level) return { at: time, price: Math.min(open, level) }
    } else if (previousClose !== null) {
      const price = moveOf(high, previousClose) >= moveOf(low, previousClose) ? high : low
      if (moveOf(price, previousClose) >= alert.limit) return { at: time, price }
    }
  }
  return null
}

/** The longest list of candles that can be asked for */
const MOST = 5000
const PER_DAY = { '5m': 78, '1h': 7 }

/** Which candles reach back to a session before `from`. Coarser ones after a long time. */
export function candlesSince(
  from: number,
  now: number,
  market: Market,
): { timeframe: Timeframe; limit: number } {
  const start = Math.max(from, now - LIFETIME)
  const days =
    tradingDaysBetween(marketDate(start, market), marketDate(now, market), market).length + 1
  const timeframe = days * PER_DAY['5m'] <= MOST ? '5m' : '1h'
  return { timeframe, limit: Math.min(MOST, days * PER_DAY[timeframe]) }
}

/** On how many of the days the price was this far from the close before at some point. */
export function daysWithMove(limit: number, daily: Candle[]) {
  return daily
    .slice(1)
    .filter(({ high, low }, i) =>
      [high, low].some((price) => moveOf(price, daily[i]!.close) >= limit),
    ).length
}

/** The latest day before today on which the price was at this level, or jumped over it. */
export function lastDayAt(level: number, daily: Candle[]): number | null {
  const past = daily.slice(0, -1)
  const found = past.findLastIndex(({ high, low }, i) => {
    const close = past[i - 1]?.close ?? low
    return Math.min(low, close) <= level && Math.max(high, close) >= level
  })
  return past[found]?.time ?? null
}
