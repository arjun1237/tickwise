import { describe, expect, it } from 'vitest'

import { holidays } from './holidays'
import { latestSession, marketDate, marketStatus, sessionOn, tradingDaysBetween } from './sessions'

const utc = (time: number) => new Date(time).toISOString()

describe('sessionOn', () => {
  it.each([
    ['IN', '2026-12-24', '2026-12-24T03:45:00.000Z', '2026-12-24T10:00:00.000Z'],
    ['US', '2026-12-23', '2026-12-23T14:30:00.000Z', '2026-12-23T21:00:00.000Z'],
    // Closes early
    ['US', '2026-12-24', '2026-12-24T14:30:00.000Z', '2026-12-24T18:00:00.000Z'],
    // Daylight saving time
    ['US', '2026-07-01', '2026-07-01T13:30:00.000Z', '2026-07-01T20:00:00.000Z'],
    // First sessions after the clocks change
    ['US', '2026-03-09', '2026-03-09T13:30:00.000Z', '2026-03-09T20:00:00.000Z'],
    ['US', '2026-11-02', '2026-11-02T14:30:00.000Z', '2026-11-02T21:00:00.000Z'],
  ] as const)('%s on %s', (market, date, open, close) => {
    const session = sessionOn(date, market)
    expect([utc(session.open), utc(session.close)]).toEqual([open, close])
  })
})

describe('latestSession', () => {
  it.each([
    ['during a session', '2026-12-24T05:00:00Z', '2026-12-24'],
    ['before the open', '2026-12-24T03:00:00Z', '2026-12-23'],
    ['on a Sunday', '2026-12-20T05:00:00Z', '2026-12-18'],
    ['before the open on a Monday', '2026-12-21T03:00:00Z', '2026-12-18'],
    ['on a holiday next to a weekend', '2026-12-27T05:00:00Z', '2026-12-24'],
  ])('%s', (_, now, date) => {
    expect(latestSession(Date.parse(now), 'IN').date).toBe(date)
  })
})

describe('holidays', () => {
  const dates = Object.values(holidays).flatMap((list) => Object.keys(list))

  it.each(dates)('%s is a real weekday', (date) => {
    expect(new Date(date).toISOString().slice(0, 10)).toBe(date)
    expect([1, 2, 3, 4, 5]).toContain(new Date(date).getUTCDay())
  })

  it('are left out of the trading days', () => {
    expect(tradingDaysBetween('2026-12-23', '2026-12-29', 'IN')).toEqual([
      '2026-12-23',
      '2026-12-24',
      '2026-12-28',
      '2026-12-29',
    ])
  })
})

describe('marketStatus', () => {
  it.each([
    ['open', 'IN', '2026-12-24T05:00:00Z', true, '2026-12-24T10:00:00.000Z', undefined],
    ['at the close', 'IN', '2026-12-24T10:00:00Z', false, '2026-12-28T03:45:00.000Z', undefined],
    ['on a holiday', 'IN', '2026-12-25T05:00:00Z', false, '2026-12-28T03:45:00.000Z', 'Christmas'],
    ['before the open', 'US', '2026-12-24T14:00:00Z', false, '2026-12-24T14:30:00.000Z', undefined],
    [
      'after an early close',
      'US',
      '2026-12-24T19:00:00Z',
      false,
      '2026-12-28T14:30:00.000Z',
      undefined,
    ],
  ] as const)('%s', (_, market, now, isOpen, changesAt, holiday) => {
    const status = marketStatus(Date.parse(now), market)
    expect({ ...status, changesAt: utc(status.changesAt) }).toEqual({ isOpen, changesAt, holiday })
  })
})

it('uses the date in the market, not in UTC', () => {
  const time = Date.parse('2026-12-24T01:00:00Z')
  expect(marketDate(time, 'IN')).toBe('2026-12-24')
  expect(marketDate(time, 'US')).toBe('2026-12-23')
})
