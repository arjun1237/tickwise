import { describe, expect, it } from 'vitest'

import type { TrustPayout } from '@/lib/schemas/market-data'

import {
  lastYearOf,
  newestSplit,
  payoutChange,
  payoutCheckDays,
  payoutYears,
  splitOf,
} from './payouts'

/** 10 per payout, of which 4 are the investor's own money unless the split isn't known */
const pay = (exDate: string, isKnown = true): TrustPayout => ({
  exDate,
  amount: 10,
  parts: isKnown
    ? [
        { kind: 'ownMoney', amount: 4 },
        { kind: 'dividend', amount: 6 },
      ]
    : null,
})

const quarters = ['2025-11-05', '2026-02-05', '2026-05-05', '2026-08-05', '2026-11-04']

describe('lastYearOf', () => {
  it('counts a payout once a year, even if it comes a day earlier than the year before', () => {
    const payouts = quarters.map((date) => pay(date))
    expect(lastYearOf(payouts, 4, '2026-11-04')).toEqual({ count: 4, total: 40, isFull: true })
  })

  it('says when there is no full year, for a new trust or one that stopped', () => {
    const payouts = quarters.map((date) => pay(date))
    expect(lastYearOf(payouts.slice(-2), 4, '2026-11-04').isFull).toBe(false)
    expect(lastYearOf(payouts, 4, '2027-08-20')).toMatchObject({ count: 2, isFull: false })
    expect(lastYearOf([], 4, '2026-11-04')).toEqual({ count: 0, total: 0, isFull: false })
  })
})

describe('payoutChange', () => {
  const years = ['2024-11-05', '2025-02-05', '2025-05-05', '2025-08-05', ...quarters.slice(0, 4)]
  const paid = (amounts: number[]) =>
    amounts.map((amount, i) => ({ exDate: years[i]!, amount, parts: null }))

  it('compares the last twelve months with the twelve before', () => {
    expect(payoutChange(paid([10, 10, 10, 10, 10, 10, 10, 6]), 4, '2026-08-05')).toBeCloseTo(-0.1)
    expect(payoutChange(paid([10, 10, 10, 10, 11, 11, 11, 11]), 4, '2026-08-05')).toBeCloseTo(0.1)
  })

  it('leaves out what was paid later, and needs two years', () => {
    const payouts = paid([10, 10, 10, 10, 10, 10, 10, 6])
    expect(payoutChange(payouts, 4, '2026-08-04')).toBeNull()
    expect(payoutChange(payouts.slice(0, 5), 4, '2026-08-05')).toBeNull()
  })

  it('counts a payout that never came as a cut', () => {
    const payouts = paid([10, 10, 10, 10, 10, 10, 10, 10])
    expect(payoutCheckDays(payouts, 4, '2026-12-01')).toEqual(years)
    const late = payoutCheckDays(payouts, 4, '2026-12-31')
    expect(late).toEqual([...years, '2026-12-10'])
    expect(payoutChange(payouts, 4, late.at(-1)!)).toBeCloseTo(-0.25)
    expect(payoutChange(payouts, 4, '2028-01-01')).toBe(-1)
  })
})

describe('splitOf', () => {
  it('adds up the parts, with the own money last', () => {
    expect(splitOf([pay('2026-05-05'), pay('2026-08-05')])).toEqual({
      parts: [
        { kind: 'dividend', amount: 12, share: 0.6 },
        { kind: 'ownMoney', amount: 8, share: 0.4 },
      ],
      total: 20,
      ownShare: 0.4,
    })
  })

  it('is unknown if it is for one of them', () => {
    expect(splitOf([pay('2026-05-05'), pay('2026-08-05', false)])).toBeNull()
    expect(splitOf([])).toBeNull()
  })
})

describe('payoutYears', () => {
  it('ends the year in March in India and in December in the US', () => {
    const payouts = quarters.map((date) => pay(date))
    const years = (market: 'IN' | 'US') =>
      payoutYears(payouts, 4, market).map(({ endDate, total }) => [endDate, total])
    expect(years('IN')).toEqual([
      ['2026-03-31', 20],
      ['2027-03-31', 30],
    ])
    expect(years('US')).toEqual([
      ['2025-12-31', 10],
      ['2026-12-31', 40],
    ])
  })
})

describe('newestSplit', () => {
  it('is that of the last twelve months if all of it is known', () => {
    const payouts = quarters.map((date) => pay(date))
    expect(newestSplit(payouts, 4, 'IN')).toMatchObject({ endDate: null, split: { total: 40 } })
  })

  it('is that of the last known year otherwise', () => {
    const payouts = quarters.map((date) => pay(date, date < '2026'))
    expect(newestSplit(payouts, 4, 'US')).toMatchObject({
      endDate: '2025-12-31',
      split: { total: 10 },
    })
    expect(newestSplit([pay('2026-05-05', false)], 4, 'US')).toBeNull()
  })
})
