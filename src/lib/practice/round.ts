import { z } from 'zod'

import { marketDate } from '@/lib/market/sessions'
import type { Candle, Market } from '@/lib/schemas/market-data'

export const spanSchema = z.enum(['week', 'month', 'year'])
/** How far ahead a practice call looks. */
export type Span = z.infer<typeof spanSchema>

/** In trading days: how far ahead the call looks, and how much of the past the chart shows. */
export const spanDays = {
  week: { ahead: 5, shown: 120 },
  month: { ahead: 21, shown: 250 },
  year: { ahead: 250, shown: 500 },
} as const satisfies Record<Span, { ahead: number; shown: number }>

/** About two years, so that every chart is full and the clues have something to go by. */
const MIN_PAST = 500
const MONTH = 21
const YEAR = 250
const LONG_AVERAGE = 200

/** The first and last candle a call can be made on, or null with too little history. */
export function momentRange(candles: Candle[], span: Span) {
  const first = MIN_PAST
  const last = candles.length - 1 - spanDays[span].ahead
  return last < first ? null : { first, last }
}

type MomentRange = NonNullable<ReturnType<typeof momentRange>>

/** The candle at a random `position` from 0 up to 1. */
export const momentAt = ({ first, last }: MomentRange, position: number) =>
  first + Math.floor(position * (last - first + 1))

/** The last trading day up to a `YYYY-MM-DD` date, or the nearest one that can be used. */
export function momentOn(
  candles: Candle[],
  { first, last }: MomentRange,
  date: string,
  market: Market,
) {
  // Dates in this form sort like text
  const found = candles.findLastIndex(({ time }) => marketDate(time, market) <= date)
  return Math.min(last, Math.max(first, found))
}

export interface Clues {
  /** How often the price was higher after the same time, in the past up to that day */
  usuallyHigher: number
  /** The change over the last month */
  monthMove: number
  /** How far the price is above the average close of the last 200 days */
  aboveAverage: number
  /** 0 at the lowest close of the last year, 1 at the highest */
  yearPlace: number
}

/** What could be known at the close of candle `at`. Never looks at a later one. */
export function findClues(candles: Candle[], at: number, span: Span): Clues {
  const closes = candles.slice(0, at + 1).map(({ close }) => close)
  const { ahead } = spanDays[span]
  const now = closes[at]!
  const starts = closes.slice(0, closes.length - ahead)
  const higher = starts.filter((close, i) => closes[i + ahead]! > close).length
  const recent = closes.slice(-LONG_AVERAGE)
  const year = closes.slice(-YEAR)
  const low = Math.min(...year)
  const high = Math.max(...year)
  return {
    usuallyHigher: higher / starts.length,
    monthMove: now / closes[at - MONTH]! - 1,
    aboveAverage: now / (recent.reduce((sum, close) => sum + close, 0) / recent.length) - 1,
    yearPlace: high === low ? 0.5 : (now - low) / (high - low),
  }
}

export interface Outcome {
  /** From the close on the day of the call to the close at the end */
  change: number
  /** The lowest and highest price on the way, compared with the start */
  lowest: number
  highest: number
}

export function findOutcome(candles: Candle[], at: number, span: Span): Outcome {
  const start = candles[at]!.close
  const future = candles.slice(at + 1, at + 1 + spanDays[span].ahead)
  return {
    change: future.at(-1)!.close / start - 1,
    lowest: Math.min(...future.map(({ low }) => low)) / start - 1,
    highest: Math.max(...future.map(({ high }) => high)) / start - 1,
  }
}
