import type { Candle, Market, Quote, Timeframe } from '@/lib/schemas/market-data'

import { latestSession, marketDate, nextSession } from './sessions'

/** Length of the candles that are shorter than a session. */
export const minutesPerCandle = { '1m': 1, '5m': 5, '15m': 15, '1h': 60 } as const

type IntradayTimeframe = keyof typeof minutesPerCandle

export const isIntraday = (timeframe: Timeframe): timeframe is IntradayTimeframe =>
  timeframe in minutesPerCandle

/** The candle a `YYYY-MM-DD` date belongs to. Weeks start on Monday, months on the 1st. */
export function periodOf(date: string, timeframe: Exclude<Timeframe, IntradayTimeframe>) {
  if (timeframe === '1D') return date
  if (timeframe === '1M') return date.slice(0, 7)
  const day = new Date(date)
  day.setUTCDate(day.getUTCDate() - ((day.getUTCDay() + 6) % 7))
  return day.toISOString().slice(0, 10)
}

/**
 * Adds a live quote to the candles: it updates the last one or starts the next. A quote from
 * before the last candle changes nothing. Weekly and monthly volume stays as it was loaded,
 * because a quote only knows the volume of its own day.
 */
export function withQuote(
  candles: Candle[],
  quote: Quote,
  timeframe: Timeframe,
  market: Market,
): Candle[] {
  const last = candles.at(-1)
  if (!last) return candles
  const { price } = quote
  const session = latestSession(quote.time, market)
  const finished = candles.slice(0, -1)

  if (!isIntraday(timeframe)) {
    const { open, high, low, volume } = quote
    const isSamePeriod =
      periodOf(marketDate(last.time, market), timeframe) === periodOf(session.date, timeframe)
    if (isSamePeriod) {
      const updated = {
        ...last,
        high: Math.max(last.high, high),
        low: Math.min(last.low, low),
        close: price,
        volume: timeframe === '1D' ? volume : last.volume,
      }
      return [...finished, updated]
    }
    if (session.open < last.time) return candles
    return [...candles, { time: session.open, open, high, low, close: price, volume }]
  }

  const size = minutesPerCandle[timeframe] * 60_000
  // The closing price belongs to the last candle, not to one after the close
  const elapsed = Math.min(quote.time, session.close - 1) - session.open
  const time = session.open + Math.floor(elapsed / size) * size
  if (time < last.time) return candles

  // What the day traded in total, minus what its earlier candles traded
  const earlier = time === last.time ? finished : candles
  const traded = earlier.reduce(
    (sum, candle) => (candle.time >= session.open ? sum + candle.volume : sum),
    0,
  )
  const volume = Math.max(0, quote.volume - traded)

  if (time > last.time) {
    return [...candles, { time, open: price, high: price, low: price, close: price, volume }]
  }
  const updated = {
    ...last,
    high: Math.max(last.high, price),
    low: Math.min(last.low, price),
    close: price,
    volume,
  }
  return [...finished, updated]
}

/** The candles without the last one if it can still change. */
export function finishedCandles(
  candles: Candle[],
  timeframe: Timeframe,
  market: Market,
  now: number,
): Candle[] {
  const last = candles.at(-1)
  if (!last) return candles
  let isFinished: boolean
  if (isIntraday(timeframe)) {
    const end = last.time + minutesPerCandle[timeframe] * 60_000
    // The last candle of a session can be cut short by the close
    isFinished = now >= Math.min(end, latestSession(last.time, market).close)
  } else {
    const period = periodOf(marketDate(last.time, market), timeframe)
    const session = latestSession(now, market)
    // Until the close, the session in progress can still change its candle
    const next = now < session.close ? session : nextSession(now, market)
    isFinished = periodOf(next.date, timeframe) !== period
  }
  return isFinished ? candles : candles.slice(0, -1)
}

/** Averaged candles that make a trend easier to see. Their prices were never traded. */
export function heikinAshi(candles: Candle[]): Candle[] {
  let previous: { open: number; close: number } | undefined
  return candles.map((candle) => {
    const { open, high, low, close } = candle
    const averageClose = (open + high + low + close) / 4
    const averageOpen = previous ? (previous.open + previous.close) / 2 : (open + close) / 2
    previous = { open: averageOpen, close: averageClose }
    return {
      ...candle,
      open: averageOpen,
      high: Math.max(high, averageOpen, averageClose),
      low: Math.min(low, averageOpen, averageClose),
      close: averageClose,
    }
  })
}
