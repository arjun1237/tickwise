import { describe, expect, it } from 'vitest'

import { latestSession, marketDate, sessionOn } from './sessions'

const utc = (time: number) => new Date(time).toISOString()

describe('sessionOn', () => {
  it.each([
    ['IN', '2026-12-24', '2026-12-24T03:45:00.000Z', '2026-12-24T10:00:00.000Z'],
    ['US', '2026-12-24', '2026-12-24T14:30:00.000Z', '2026-12-24T21:00:00.000Z'],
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
  ])('%s', (_, now, date) => {
    expect(latestSession(Date.parse(now), 'IN').date).toBe(date)
  })
})

it('uses the date in the market, not in UTC', () => {
  const time = Date.parse('2026-12-24T01:00:00Z')
  expect(marketDate(time, 'IN')).toBe('2026-12-24')
  expect(marketDate(time, 'US')).toBe('2026-12-23')
})
