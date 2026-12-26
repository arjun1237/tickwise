import { describe, expect, it } from 'vitest'

import type { FinancialYear } from '@/lib/schemas/fundamentals'
import type { Candle } from '@/lib/schemas/market-data'
import type { NewsStory } from '@/lib/schemas/news'

import { dayMoves, eventsByDay, marketSide, marksByCandle } from './day-events'
import { sessionOn, tradingDaysBetween } from './sessions'

const candle = (date: string, close: number): Candle => ({
  time: sessionOn(date, 'IN').open,
  open: close,
  high: close,
  low: close,
  close,
  volume: 0,
})
const timeOf = (date: string) => sessionOn(date, 'IN').open

const dates = tradingDaysBetween('2026-08-03', '2026-12-23', 'IN')
/** Moves 1% up and down in turn, then falls 5% on the last day. */
const candles = dates.map((date, i) =>
  candle(date, i === dates.length - 1 ? 95 : i % 2 === 0 ? 101 : 100),
)

describe('dayMoves', () => {
  it('judges each day by the days before it', () => {
    const days = dayMoves(candles)
    expect(days).toHaveLength(dates.length - 1)
    expect(days.filter(({ isUnusual }) => isUnusual).map(({ time }) => time)).toEqual([
      timeOf('2026-12-23'),
    ])
    expect(days.at(-1)!.usual).toBeCloseTo(0.01, 3)
  })

  it('calls nothing unusual without enough history', () => {
    const days = dayMoves([...candles.slice(0, 10), candle('2026-12-23', 300)])
    expect(days.at(-1)).toMatchObject({ usual: null, isUnusual: false })
    expect(dayMoves([])).toEqual([])
    expect(dayMoves(candles.slice(0, 1))).toEqual([])
  })

  it('knows a day the same way whatever came after it', () => {
    expect(dayMoves(candles.slice(0, -5)).at(-1)).toEqual(dayMoves(candles).at(-6))
  })
})

const story = (publishedAt: string): NewsStory => ({
  id: publishedAt,
  title: 'A story',
  source: 'A source',
  url: 'https://example.com',
  publishedAt: Date.parse(publishedAt),
  symbols: [],
  isSample: true,
})
const none = { stories: [], years: [], dividends: [] }
const days = ['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-28'].map((date) => ({
  time: timeOf(date),
}))

describe('eventsByDay', () => {
  it.each([
    // NSE trades from 03:45 to 10:00 UTC
    ['before the open', '2026-12-22T03:00:00Z', '2026-12-22', true],
    ['during trading', '2026-12-22T06:00:00Z', '2026-12-22', false],
    ['after the close', '2026-12-22T10:00:00Z', '2026-12-23', true],
    ['on a holiday', '2026-12-25T06:00:00Z', '2026-12-28', true],
  ])('puts a story from %s on the day that could react', (_, time, date, isBeforeOpen) => {
    const events = eventsByDay(days, { ...none, stories: [story(time)] }, 'IN')
    expect([...events]).toEqual([
      [timeOf(date), [{ kind: 'story', story: story(time), isBeforeOpen }]],
    ])
  })

  it('leaves out what is older or newer than the days', () => {
    const stories = [story('2026-12-20T06:00:00Z'), story('2026-12-28T11:00:00Z')]
    const dividends = [{ exDate: '2026-12-18', amount: 1 }]
    expect(eventsByDay(days, { ...none, stories, dividends }, 'IN').size).toBe(0)
    expect(eventsByDay([], { ...none, stories }, 'IN').size).toBe(0)
  })

  it('moves a date without trading to the next trading day', () => {
    const results = { publishedOn: '2026-12-26' } as FinancialYear
    const dividend = { exDate: '2026-12-23', amount: 1 }
    const events = eventsByDay(days, { ...none, years: [results], dividends: [dividend] }, 'IN')
    expect(events.get(timeOf('2026-12-28'))).toEqual([{ kind: 'results', results }])
    expect(events.get(timeOf('2026-12-23'))).toEqual([{ kind: 'dividend', dividend }])
  })
})

it.each([
  [-0.04, -0.03, 'with'],
  [-0.04, -0.01, 'little'],
  [-0.04, 0.01, 'against'],
  [-0.04, 0.0005, 'little'],
  [0.03, -0.02, 'against'],
])('a move of %s beside an index at %s is "%s"', (change, index, side) => {
  expect(marketSide(change, index)).toBe(side)
})

it('gathers the days of a longer candle', () => {
  const week = [{ time: timeOf('2026-12-14') }, { time: timeOf('2026-12-21') }]
  const move = (date: string, change: number, isUnusual: boolean) => ({
    time: timeOf(date),
    change,
    usual: 0.01,
    isUnusual,
  })
  const moves = [
    move('2026-12-15', 0.001, false),
    move('2026-12-21', 0.03, true),
    move('2026-12-23', -0.03, true),
  ]
  const events = eventsByDay(
    moves,
    {
      ...none,
      stories: [story('2026-12-21T06:00:00Z'), story('2026-12-23T06:00:00Z')],
      dividends: [{ exDate: '2026-12-21', amount: 1 }],
    },
    'IN',
  )
  expect(marksByCandle(week, moves, events)).toEqual([
    { time: timeOf('2026-12-21'), up: true, down: true, kinds: ['story', 'dividend'] },
  ])
})
