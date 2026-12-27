import { describe, expect, it } from 'vitest'

import { marketHours, nextShift, openBetween } from './hours'
import { sessionOn } from './sessions'

const at = (time: string) => Date.parse(time)
const utc = (time: number) => new Date(time).toISOString().slice(0, 16)

describe('marketHours', () => {
  it('shows the session in progress', () => {
    const { isOpen, session } = marketHours(at('2026-12-23T05:00:00Z'), 'IN')
    expect([isOpen, session.date]).toEqual([true, '2026-12-23'])
  })

  it.each([
    ['later today', 'US', '2026-12-23T12:00:00Z', '2026-12-23', false],
    ['after a weekend', 'IN', '2026-12-27T12:00:00Z', '2026-12-28', true],
    ['after a holiday and a weekend', 'IN', '2026-12-25T05:00:00Z', '2026-12-28', false],
  ] as const)('shows the next session %s', (_, market, now, date, isWeekend) => {
    expect(marketHours(at(now), market)).toMatchObject({
      isOpen: false,
      session: { date },
      isWeekend,
    })
  })

  it('looks for the next holiday after today', () => {
    expect(marketHours(at('2026-12-25T15:00:00Z'), 'US')).toMatchObject({
      holiday: 'Christmas',
      nextHoliday: { date: '2027-01-01', name: "New Year's Day" },
    })
  })

  it('knows no holiday beyond the published ones', () => {
    expect(marketHours(at('2027-12-01T05:00:00Z'), 'IN').nextHoliday).toBeNull()
  })

  it.each([
    ['today', '2026-12-24T15:00:00Z', '2026-12-24'],
    ['before the next holiday', '2026-12-22T15:00:00Z', '2026-12-24'],
    ['in the next session, right after a holiday', '2026-11-26T15:00:00Z', '2026-11-27'],
    ['not when a holiday comes first', '2026-11-20T15:00:00Z', undefined],
    ['not once it is over', '2026-12-24T19:00:00Z', undefined],
  ])('mentions an early close: %s', (_, now, date) => {
    expect(marketHours(at(now), 'US').earlyClose?.date).toBe(date)
  })
})

describe('openBetween', () => {
  const parts = (start: string, end: string, market: 'IN' | 'US') =>
    openBetween(at(start), at(end), market).map(({ from, to }) => [utc(from), utc(to)])

  it('splits a night session over two parts of a day in India', () => {
    expect(parts('2026-12-23T00:00:00+05:30', '2026-12-24T00:00:00+05:30', 'US')).toEqual([
      ['2026-12-22T18:30', '2026-12-22T21:00'],
      ['2026-12-23T14:30', '2026-12-23T18:30'],
    ])
  })

  it('is empty on a day without trading', () => {
    expect(parts('2026-12-27T00:00:00+05:30', '2026-12-28T00:00:00+05:30', 'IN')).toEqual([])
  })
})

describe('nextShift', () => {
  const timeIn = (timeZone: string) => {
    const format = new Intl.DateTimeFormat('en-GB', { timeZone, timeStyle: 'short' })
    return (time: number) => format.format(time)
  }

  it.each([
    ['the US clocks change', '2027-03-08', 'US', 'Asia/Kolkata', '2027-03-15'],
    ['the clocks of the user change', '2027-03-08', 'IN', 'America/New_York', '2027-03-15'],
    ['both change together', '2027-03-08', 'US', 'America/New_York', undefined],
    ['the change is far off', '2027-02-01', 'US', 'Asia/Kolkata', undefined],
  ] as const)('when %s', (_, date, market, zone, shifted) => {
    expect(nextShift(sessionOn(date, market), market, timeIn(zone))?.date).toBe(shifted)
  })
})
