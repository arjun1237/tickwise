import { describe, expect, it } from 'vitest'

import { marketHours } from './hours'
import {
  describeDay,
  describeForUser,
  describeSession,
  describeWait,
  formatWait,
} from './hours-words'
import { sessionOn } from './sessions'

const MINUTE = 60_000

it.each([
  [1, '1 min'],
  [60, '1 h'],
  [135, '2 h 15 min'],
  [24 * 60, '1 day'],
  [52 * 60 + 20, '2 days 4 h'],
])('writes %d minutes as %s', (minutes, words) => {
  expect(formatWait(minutes * MINUTE)).toBe(words)
})

it.each([
  ['open', 'IN', '2026-12-23T07:45:00Z', 'Closes in 2 h 15 min'],
  ['at night', 'US', '2026-12-23T12:00:00Z', 'Opens in 2 h 30 min'],
  ['on a weekend', 'IN', '2026-12-27T03:45:00Z', 'Closed for the weekend. Opens in 1 day'],
  ['on a holiday', 'IN', '2026-12-25T03:45:00Z', 'Closed for Christmas. Opens in 3 days'],
] as const)('says how long to wait %s', (_, market, now, words) => {
  expect(describeWait(marketHours(Date.parse(now), market), Date.parse(now))).toBe(words)
})

describe('hours', () => {
  it('are on the clock of the market, with an early close', () => {
    expect(describeSession(sessionOn('2026-12-28', 'IN'), 'IN')).toBe('Mon 28 Dec, 09:15–15:30 IST')
    expect(describeSession(sessionOn('2026-12-24', 'US'), 'US')).toBe('Thu 24 Dec, 09:30–13:00 ET')
  })

  it.each([
    ['past midnight', 'US', 'Asia/Kolkata', 'Mon 20:00 – Tue 02:30'],
    ['on one day', 'IN', 'Europe/London', 'Mon 03:45–10:00'],
    ['the evening before', 'IN', 'America/New_York', 'Sun 22:45 – Mon 05:00'],
    ['the same as in the market', 'IN', 'Asia/Kolkata', null],
  ] as const)('are also told for the user: %s', (_, market, zone, words) => {
    expect(describeForUser(sessionOn('2026-12-28', market), market, zone)).toBe(words)
  })
})

it('names a date without a time', () => {
  expect(describeDay('2027-01-01')).toBe('Fri 1 Jan')
})
