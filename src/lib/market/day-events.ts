import type { Dividend, FinancialYear } from '@/lib/schemas/fundamentals'
import type { Candle, Market } from '@/lib/schemas/market-data'
import type { NewsStory } from '@/lib/schemas/news'

import { marketDate, sessionOn } from './sessions'
import { UNUSUAL, usualMove } from './watching'

// What is known about a trading day. Nothing here says why a price moved: something that came
// out before a move isn't its reason for that alone.

/** About a year */
const DAYS = 250
/** `usualMove` looks back 60 moves, which take 61 closes. */
const CLOSES = 61

export interface DayMove {
  /** When the session opened, as in its candle */
  time: number
  /** From the close before */
  change: number
  /** How far the price usually moved in a day until then. Null if the history is too short. */
  usual: number | null
  isUnusual: boolean
}

/** The moves of the past year, oldest first. Expects daily candles, oldest first. */
export function dayMoves(candles: Candle[]): DayMove[] {
  const closes = candles.map(({ close }) => close)
  const first = Math.max(1, candles.length - DAYS)
  return candles.slice(first).map(({ time, close }, i) => {
    const place = first + i
    const change = close / closes[place - 1]! - 1
    const usual = usualMove(closes.slice(Math.max(0, place - CLOSES), place))
    return { time, change, usual, isUnusual: !!usual && Math.abs(change) >= UNUSUAL * usual }
  })
}

export type DayEvent =
  | { kind: 'story'; story: NewsStory; isBeforeOpen: boolean }
  | { kind: 'results'; results: FinancialYear }
  | { kind: 'dividend'; dividend: Dividend }

export interface EventSources {
  stories: NewsStory[]
  years: FinancialYear[]
  dividends: Dividend[]
}

/**
 * What came out for each day, by the time of the day. A story from after the close belongs to the
 * next trading day, as only that one could react. Something from a day without trading does too.
 */
export function eventsByDay(
  days: Pick<DayMove, 'time'>[],
  { stories, years, dividends }: EventSources,
  market: Market,
) {
  const sessions = days.map(({ time }) => ({
    time,
    ...sessionOn(marketDate(time, market), market),
  }))
  const found = new Map<number, DayEvent[]>()
  const start = sessions[0]
  if (!start) return found
  const add = (session: (typeof sessions)[number] | undefined, event: DayEvent) => {
    if (session) found.set(session.time, [...(found.get(session.time) ?? []), event])
  }
  for (const results of years) {
    const { publishedOn } = results
    if (publishedOn < start.date) continue
    add(
      sessions.find(({ date }) => date >= publishedOn),
      { kind: 'results', results },
    )
  }
  for (const dividend of dividends) {
    if (dividend.exDate < start.date) continue
    add(
      sessions.find(({ date }) => date >= dividend.exDate),
      { kind: 'dividend', dividend },
    )
  }
  for (const story of stories.toSorted((a, b) => a.publishedAt - b.publishedAt)) {
    if (story.publishedAt < start.open) continue
    const session = sessions.find(({ close }) => story.publishedAt < close)
    add(session, {
      kind: 'story',
      story,
      isBeforeOpen: !!session && story.publishedAt < session.open,
    })
  }
  return found
}

/** What the market did beside a stock on the same day. */
export type MarketSide = 'with' | 'against' | 'little'

/** Smaller moves of an index say little about a direction. */
const FLAT = 0.001

export function marketSide(change: number, index: number): MarketSide {
  if (Math.abs(index) >= FLAT && Math.sign(index) !== Math.sign(change)) return 'against'
  return Math.abs(index) >= Math.abs(change) / 2 ? 'with' : 'little'
}

export interface CandleMarks {
  /** Of the candle */
  time: number
  /** Whether a day in it rose or fell unusually far */
  up: boolean
  down: boolean
  /** What came out in it, each kind once */
  kinds: DayEvent['kind'][]
}

const kindOrder: DayEvent['kind'][] = ['story', 'results', 'dividend']

/** The candles that hold something to mark. They can be longer than a day, but not shorter. */
export function marksByCandle(
  candles: Pick<Candle, 'time'>[],
  days: DayMove[],
  events: Map<number, DayEvent[]>,
): CandleMarks[] {
  const marks = new Map<number, CandleMarks>()
  for (const { time, change, isUnusual } of days) {
    const kinds = events.get(time)?.map(({ kind }) => kind) ?? []
    if (!isUnusual && kinds.length === 0) continue
    const candle = candles.findLast((item) => item.time <= time)
    if (!candle) continue
    const mark = marks.get(candle.time) ?? { time: candle.time, up: false, down: false, kinds: [] }
    marks.set(candle.time, {
      ...mark,
      up: mark.up || (isUnusual && change > 0),
      down: mark.down || (isUnusual && change < 0),
      kinds: kindOrder.filter((kind) => mark.kinds.includes(kind) || kinds.includes(kind)),
    })
  }
  return [...marks.values()]
}
