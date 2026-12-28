import { describe, expect, it } from 'vitest'

import type { Candle, Quote } from '@/lib/schemas/market-data'

import {
  candlesSince,
  createAlert,
  daysWithMove,
  firstHit,
  hitByQuote,
  isSameWish,
  lastDayAt,
  LIFETIME,
  symbolOfId,
  toAlertId,
  type Alert,
} from './alerts'

// NSE trades from 03:45 to 10:00 UTC
const at = (time: string) => Date.parse(time)
const quote = (price: number, extra: Partial<Quote> = {}): Quote => ({
  symbol: 'NSE:TCS',
  price,
  previousClose: 100,
  open: 100,
  high: Math.max(100, price),
  low: Math.min(100, price),
  volume: 0,
  time: at('2026-12-22T06:02:00Z'),
  ...extra,
})
const candle = (time: string, open: number, high: number, low: number, close: number): Candle => ({
  time: at(time),
  open,
  high,
  low,
  close,
  volume: 0,
})
const stock = { market: 'IN', type: 'stock' } as const
const make = (...args: Parameters<typeof createAlert>) => createAlert(...args) as Alert
const priceAlert = (level: number) => make({ kind: 'price', level }, quote(100), stock, 0)
const moveAlert = (limit: number, from = quote(100)) =>
  make({ kind: 'move', limit }, from, stock, 0)

describe('createAlert', () => {
  it('knows the way from the price now', () => {
    expect(priceAlert(110)).toMatchObject({ way: 'up', price: 100, from: quote(100).time })
    expect(priceAlert(90)).toMatchObject({ way: 'down' })
    expect(createAlert({ kind: 'price', level: 100 }, quote(100), stock, 0)).toBeNull()
  })

  it('gives the same alert the same id', () => {
    expect(priceAlert(110).id).toBe(priceAlert(110).id)
    expect(priceAlert(110).id).not.toBe(priceAlert(111).id)
  })

  it('leaves out a move that has already happened today', () => {
    // It has come back since, but was that far away
    const moved = quote(101, { high: 104 })
    expect(moveAlert(0.03, moved).from).toBe(at('2026-12-22T10:00:00Z'))
    expect(moveAlert(0.05, moved).from).toBe(moved.time)
  })
})

describe('editing', () => {
  it('knows whether an alert would wait for something else', () => {
    expect(isSameWish(priceAlert(110), { kind: 'price', level: 110 })).toBe(true)
    expect(isSameWish(priceAlert(110), { kind: 'price', level: 111 })).toBe(false)
    expect(isSameWish(moveAlert(0.03), { kind: 'move', limit: 0.03 })).toBe(true)
    expect(isSameWish(moveAlert(1), { kind: 'price', level: 1 })).toBe(false)
  })

  it('names an alert in an address', () => {
    const { id } = priceAlert(110)
    expect(toAlertId(id)).toBe(id)
    expect(symbolOfId(id)).toBe('NSE:TCS')
    expect(toAlertId('TCS|price|110')).toBeUndefined()
    expect(toAlertId(110)).toBeUndefined()
  })
})

describe('hitByQuote', () => {
  it.each([
    [110, 109.95, false],
    [110, 110, true],
    [110, 112, true],
    [90, 90.05, false],
    [90, 90, true],
    [90, 85, true],
  ])('an alert at %s with the price at %s: %s', (level, price, isHit) => {
    expect(hitByQuote(priceAlert(level), quote(price)) !== null).toBe(isHit)
  })

  it('counts a move both ways', () => {
    expect(hitByQuote(moveAlert(0.03), quote(103.1))).toMatchObject({ price: 103.1 })
    expect(hitByQuote(moveAlert(0.03), quote(96.9))).toMatchObject({ price: 96.9 })
    expect(hitByQuote(moveAlert(0.03), quote(102))).toBeNull()
  })

  it('ignores quotes from before it was set and after it expired', () => {
    const { time } = quote(100)
    expect(hitByQuote(priceAlert(110), quote(120, { time: time - 1 }))).toBeNull()
    expect(hitByQuote(priceAlert(110), quote(120, { time: time + LIFETIME + 1 }))).toBeNull()
  })
})

describe('firstHit', () => {
  const candles = [
    candle('2026-12-21T09:55:00Z', 100, 100, 100, 100),
    // Before the alert, partly before it, and after it
    candle('2026-12-22T05:55:00Z', 100, 120, 80, 100),
    candle('2026-12-22T06:00:00Z', 100, 120, 80, 100),
    candle('2026-12-22T06:05:00Z', 100, 104, 99, 102),
    candle('2026-12-22T09:55:00Z', 102, 105, 100, 100),
    // Opens lower the next day
    candle('2026-12-23T03:45:00Z', 94, 95, 93, 94),
  ]

  it('finds the first time a level was reached after it was set', () => {
    expect(firstHit(priceAlert(103), candles)).toEqual({
      at: at('2026-12-22T06:05:00Z'),
      price: 103,
    })
    expect(firstHit(priceAlert(105), candles)?.at).toBe(at('2026-12-22T09:55:00Z'))
    expect(firstHit(priceAlert(106), candles)).toBeNull()
  })

  it('takes the first price after a jump over the level', () => {
    expect(firstHit(priceAlert(97), candles)).toEqual({ at: at('2026-12-23T03:45:00Z'), price: 94 })
  })

  it('measures a move from the close of the day before', () => {
    // 105 on the first day is +5%, and 93 on the second is −7%
    expect(firstHit(moveAlert(0.05), candles)?.at).toBe(at('2026-12-22T09:55:00Z'))
    expect(firstHit(moveAlert(0.06), candles)).toEqual({
      at: at('2026-12-23T03:45:00Z'),
      price: 93,
    })
    // Without the day before, the first move can't be measured
    expect(firstHit(moveAlert(0.05), candles.slice(1))?.at).toBe(at('2026-12-23T03:45:00Z'))
  })

  it('stops when the alert has expired', () => {
    const late = candle('2027-12-24T04:00:00Z', 200, 200, 200, 200)
    expect(firstHit(priceAlert(150), [...candles, late])).toBeNull()
  })
})

it('asks for candles back to the session before the alert', () => {
  const from = at('2026-12-22T06:00:00Z')
  expect(candlesSince(from, at('2026-12-23T06:00:00Z'), 'IN')).toEqual({
    timeframe: '5m',
    limit: 3 * 78,
  })
  expect(candlesSince(from, at('2027-06-22T06:00:00Z'), 'IN').timeframe).toBe('1h')
  expect(candlesSince(0, at('2027-06-22T06:00:00Z'), 'US').limit).toBeLessThanOrEqual(5000)
})

describe('what the past says about a wish', () => {
  const daily = [
    candle('2026-12-18T03:45:00Z', 100, 101, 99, 100),
    candle('2026-12-21T03:45:00Z', 100, 104, 100, 101),
    candle('2026-12-22T03:45:00Z', 108, 110, 108, 109),
    candle('2026-12-23T03:45:00Z', 109, 112, 109, 109),
  ]

  it('counts the days with such a move', () => {
    expect(daysWithMove(0.03, daily)).toBe(2)
    expect(daysWithMove(0.2, daily)).toBe(0)
  })

  it('finds the last day at a level, also if the price jumped over it', () => {
    expect(lastDayAt(103, daily)).toBe(daily[2]!.time)
    expect(lastDayAt(99.5, daily)).toBe(daily[0]!.time)
    expect(lastDayAt(111, daily)).toBeNull() // Only today
    expect(lastDayAt(50, daily)).toBeNull()
  })
})
