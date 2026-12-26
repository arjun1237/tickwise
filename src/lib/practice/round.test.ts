import { describe, expect, it } from 'vitest'

import type { Candle } from '@/lib/schemas/market-data'

import { findClues, findOutcome, momentAt, momentOn, momentRange } from './round'

const DAY = 86_400_000
const START = Date.UTC(2020, 0, 1, 5)

const toCandles = (closes: number[]): Candle[] =>
  closes.map((close, i) => ({
    time: START + i * DAY,
    open: close,
    high: close + 1,
    low: close - 1,
    close,
    volume: 1,
  }))

const rising = toCandles(Array.from({ length: 1000 }, (_, i) => 1000 + i))

describe('the moment of a round', () => {
  it('leaves room for the past and for the whole outcome', () => {
    const range = momentRange(rising, 'month')!
    expect(range).toEqual({ first: 500, last: 978 })
    expect(momentAt(range, 0)).toBe(500)
    expect(momentAt(range, 0.999_999)).toBe(978)
    expect(findOutcome(rising, range.last, 'month').change).toBeCloseTo(21 / 1978)
  })

  it('needs enough history', () => {
    expect(momentRange(rising.slice(0, 505), 'week')).toBeNull()
    expect(momentRange(rising.slice(0, 506), 'week')).toEqual({ first: 500, last: 500 })
  })

  it('finds a date, or the nearest one that can be used', () => {
    const range = momentRange(rising, 'month')!
    const on = (date: string) => momentOn(rising, range, date, 'IN')
    expect(on('2021-08-23')).toBe(600)
    expect(on('2010-01-01')).toBe(500)
    expect(on('2030-01-01')).toBe(978)
    // Without that day, the one before it
    const holiday = rising.filter((_, i) => i !== 600)
    expect(momentOn(holiday, range, '2021-08-23', 'IN')).toBe(599)
  })
})

describe('findClues', () => {
  it('never looks at a later candle', () => {
    const crash = rising.map((candle, i) => (i > 700 ? { ...candle, close: 1, low: 1 } : candle))
    for (const span of ['week', 'month', 'year'] as const) {
      expect(findClues(crash, 700, span)).toEqual(findClues(rising, 700, span))
    }
  })

  it('reads the past', () => {
    const { usuallyHigher, monthMove, aboveAverage, yearPlace } = findClues(rising, 700, 'week')
    expect(usuallyHigher).toBe(1)
    expect(monthMove).toBeCloseTo(21 / 1679)
    expect(aboveAverage).toBeCloseTo(1700 / 1600.5 - 1)
    expect(yearPlace).toBe(1)
  })

  it('counts how often the price was higher later', () => {
    // Up for 5 days and down for 5: it is higher 5 days later from 5 of 10 days
    const waves = toCandles(Array.from({ length: 605 }, (_, i) => (i % 10 < 5 ? 100 : 110)))
    expect(findClues(waves, 604, 'week').usuallyHigher).toBeCloseTo(0.5)
  })

  it('copes with a price that never moves', () => {
    const flat = toCandles(Array.from({ length: 600 }, () => 100))
    expect(findClues(flat, 550, 'week')).toMatchObject({ usuallyHigher: 0, yearPlace: 0.5 })
  })
})

it('measures the end and the way there', () => {
  const closes = Array.from({ length: 520 }, () => 100)
  closes.splice(511, 5, 90, 120, 100, 100, 105)
  closes[516] = 500 // After the end
  const outcome = findOutcome(toCandles(closes), 510, 'week')
  expect(outcome.change).toBeCloseTo(0.05)
  expect(outcome.lowest).toBeCloseTo(-0.11)
  expect(outcome.highest).toBeCloseTo(0.21)
})
