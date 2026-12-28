import { describe, expect, it } from 'vitest'

import type { FinancialYear } from '@/lib/schemas/fundamentals'
import type { Candle } from '@/lib/schemas/market-data'
import { sessionOn, tradingDaysBetween } from '@/lib/market/sessions'

import { isNewBreak, judge, judgeToday, pastRecord, type Facts } from './conditions'
import { offeredIdeas, offeredKinds, suggestLimit } from './suggestions'

const days = tradingDaysBetween('2026-01-01', '2027-06-30', 'IN')
const candle = (close: number, i: number): Candle => ({
  time: sessionOn(days[i]!, 'IN').open,
  open: close,
  high: close * 1.5,
  low: close / 2,
  close,
  volume: 1,
})
const year = (end: number, extra: Partial<FinancialYear> = {}): FinancialYear => ({
  endDate: `${end}-03-31`,
  publishedOn: `${end}-05-30`,
  revenue: 1000,
  netProfit: 100,
  equity: 500,
  debt: 250,
  earningsPerShare: 10,
  dividendPerShare: 2,
  closingPrice: 200,
  ...extra,
})
const facts = (closes: number[], years = [year(2024), year(2025)]): Facts => ({
  market: 'IN',
  candles: closes.map(candle),
  years,
  trust: null,
})
const openOf = (i: number) => sessionOn(days[i]!, 'IN').open
const closeOf = (i: number) => sessionOn(days[i]!, 'IN').close

describe('a condition about the price', () => {
  const floor = { kind: 'priceAbove', limit: 100, since: closeOf(0) } as const

  it('holds, or is near its limit', () => {
    expect(judge(floor, facts([120, 110]), 0)).toMatchObject({
      status: 'holds',
      value: 110,
      first: 120,
      brokeAt: null,
    })
    expect(judge(floor, facts([120, 102]), 0).status).toBe('near')
  })

  it('breaks at a close and not during the day', () => {
    // Every candle has a low of half its close
    expect(judge(floor, facts([120, 110]), 0).status).toBe('holds')
    expect(judge(floor, facts([120, 99, 95]), 0)).toMatchObject({
      status: 'broken',
      brokeAt: openOf(1),
    })
  })

  it('finds a break that was over before anyone looked', () => {
    expect(judge(floor, facts([120, 99, 95, 110, 120]), 0)).toMatchObject({
      status: 'holds',
      recovered: { from: openOf(1), to: openOf(3) },
    })
    expect(judge(floor, facts([120, 99, 110, 95]), 0)).toMatchObject({
      status: 'broken',
      brokeAt: openOf(3),
      recovered: { from: openOf(1), to: openOf(2) },
    })
  })

  it('waits while it was never true, and can break after that', () => {
    expect(judge(floor, facts([80, 90]), 0).status).toBe('waiting')
    expect(judge(floor, facts([80, 110]), 0).status).toBe('holds')
    expect(judge(floor, facts([80, 110, 90]), 0).status).toBe('broken')
  })

  it('ignores what happened before it was added', () => {
    const late = { ...floor, since: closeOf(2) }
    expect(judge(late, facts([120, 90, 120, 130]), 0).recovered).toBeNull()
  })

  it('counts the close of the day it was added on', () => {
    const during = { ...floor, since: openOf(1) + 60_000 }
    expect(judge(during, facts([120, 90]), 0)).toMatchObject({
      status: 'broken',
      brokeAt: openOf(1),
    })
  })

  it('compares the numbers as shown', () => {
    expect(judge(floor, facts([120, 99.996]), 0).status).toBe('near')
  })

  it('says what the live price would change, without counting it', () => {
    const live = (price: number) => ({ price, time: openOf(2) + 60_000 })
    expect(judgeToday(floor, facts([120, 110]), 0, live(90))).toBe('breaks')
    expect(judgeToday(floor, facts([120, 110]), 0, live(105))).toBeNull()
    expect(judgeToday(floor, facts([120, 90]), 0, live(105))).toBe('returns')
    // The last finished day again, after its close
    expect(judgeToday(floor, facts([120, 110]), 0, { price: 90, time: closeOf(1) })).toBeNull()
  })

  it('is news until the user has seen that break', () => {
    const broken = judge(floor, facts([120, 90]), 0)
    expect(isNewBreak(floor, broken)).toBe(true)
    expect(isNewBreak({ ...floor, seen: openOf(1) }, broken)).toBe(false)
    expect(
      isNewBreak({ ...floor, seen: openOf(1) }, judge(floor, facts([120, 90, 110, 90]), 0)),
    ).toBe(true)
  })
})

it('measures a fall from the highest close since the thesis, also after a new limit', () => {
  const fall = { kind: 'fall', limit: 0.2, since: closeOf(2) } as const
  const prices = facts([100, 200, 150, 150])
  expect(judge(fall, prices, closeOf(0))).toMatchObject({ status: 'waiting', value: 0.25 })
  expect(judge(fall, prices, closeOf(2))).toMatchObject({ status: 'holds', value: 0 })
})

it('checks the trend from the first day with a 200-day average', () => {
  const trend = { kind: 'trend', limit: 0, since: closeOf(0) } as const
  const flat = Array.from({ length: 199 }, () => 100)
  expect(judge(trend, facts(flat), 0).status).toBe('unknown')
  expect(judge(trend, facts([...flat, 120, 80]), 0)).toMatchObject({
    status: 'broken',
    brokeAt: openOf(200),
  })
})

describe('a condition about the company', () => {
  const since = Date.parse('2025-09-01')
  const roe = { kind: 'returnOnEquity', limit: 0.15, since } as const

  it('breaks on the day the results came out', () => {
    const weaker = [year(2024), year(2025), year(2026, { netProfit: 50 })]
    expect(judge(roe, facts([1], weaker), 0)).toMatchObject({
      status: 'broken',
      first: 0.2,
      value: 0.1,
      brokeAt: Date.parse('2026-05-30'),
    })
  })

  it('breaks when a figure is missing because the company does badly', () => {
    const loss = year(2026, { earningsPerShare: -1, equity: -10 })
    const years = [2022, 2023, 2024, 2025].map((end) => year(end))
    for (const [kind, limit] of [
      ['returnOnEquity', 0.1],
      ['earningsGrowth', 0],
      ['debtToEquity', 1],
    ] as const) {
      expect(judge({ kind, limit, since }, facts([1], [...years, loss]), 0)).toMatchObject({
        status: 'broken',
        value: null,
      })
    }
  })

  it('notices a dividend cut, but not the start of one', () => {
    const dividend = { kind: 'dividend', limit: 0, since } as const
    const paying = (...amounts: number[]) =>
      facts(
        [1],
        amounts.map((dividendPerShare, i) => year(2024 + i, { dividendPerShare })),
      )
    expect(judge(dividend, paying(2, 2, 1), 0).status).toBe('broken')
    expect(judge(dividend, paying(2, 2, 3), 0).status).toBe('holds')
    expect(judge(dividend, paying(0, 0, 3), 0).status).toBe('holds')
    expect(judge(dividend, paying(0, 0, 0), 0).status).toBe('unknown')
  })
})

describe('a condition about the payouts of a trust', () => {
  const dates = ['2024-05-05', '2024-11-05', '2025-05-05', '2025-11-05', '2026-05-05']
  const trust = (amounts: number[], candleCount = 200, exDates = dates): Facts => ({
    ...facts(
      Array.from({ length: candleCount }, () => 100),
      [],
    ),
    trust: {
      payoutsPerYear: 2,
      payouts: amounts.map((amount, i) => ({ exDate: exDates[i]!, amount, parts: null })),
    },
  })
  const payout = { kind: 'payout', limit: 0, since: Date.parse('2026-01-01') } as const

  it('breaks at the payout that makes the year smaller', () => {
    expect(judge(payout, trust([10, 10, 10, 10, 8]), 0)).toMatchObject({
      status: 'broken',
      first: 0,
      brokeAt: Date.parse('2026-05-05'),
    })
    expect(judge(payout, trust([10, 10, 10, 10, 11]), 0).status).toBe('holds')
  })

  it('breaks when a payout doesn’t come', () => {
    expect(judge(payout, trust([10, 10, 10, 10], 100), 0).status).toBe('holds')
    expect(judge(payout, trust([10, 10, 10, 10], 200), 0)).toMatchObject({
      status: 'broken',
      value: -0.5,
      brokeAt: Date.parse('2026-06-09'),
    })
  })

  it('is offered once there are two years to compare, and counts how often it held', () => {
    expect(offeredKinds(trust([10, 10, 10], 95, dates.slice(2)))).not.toContain('payout')
    const offered = offeredKinds(trust([10, 10, 10, 10, 8]))
    expect(offered).toEqual(['priceAbove', 'priceBelow', 'trend', 'fall', 'payout'])
    expect(offeredIdeas(offered)).toEqual(['payouts', 'rising'])
    expect(pastRecord('payout', 0, trust([10, 10, 10, 10, 8]))).toEqual({
      held: 1,
      checks: 2,
      unit: 'payouts',
    })
  })
})

it('uses the profit that was known on each day for the P/E', () => {
  const pe = { kind: 'priceToEarnings', limit: 30, since: closeOf(0) } as const
  const published = days.findIndex((day) => day >= '2026-05-30')
  const closes = Array.from({ length: published + 3 }, () => 200)
  const years = [year(2025), year(2026, { earningsPerShare: 5 })]
  expect(judge(pe, facts(closes, years), 0)).toMatchObject({
    status: 'broken',
    first: 20,
    value: 40,
    brokeAt: openOf(published),
  })
  const loss = [year(2025), year(2026, { earningsPerShare: -5 })]
  expect(judge(pe, facts(closes, loss), 0)).toMatchObject({ status: 'broken', value: null })
})

it('counts how often a limit held before', () => {
  expect(pastRecord('priceAbove', 100, facts([90, 110, 120, 95]))).toEqual({
    held: 2,
    checks: 4,
    unit: 'days',
  })
  const long = facts(Array.from({ length: 300 }, (_, i) => (i < 50 ? 1 : 200)))
  expect(pastRecord('priceAbove', 100, long)).toEqual({ held: 250, checks: 250, unit: 'days' })
  const years = [year(2024), year(2025, { netProfit: 10 })]
  expect(pastRecord('returnOnEquity', 0.15, facts([1], years))).toEqual({
    held: 1,
    checks: 2,
    unit: 'years',
  })
  expect(pastRecord('trend', 0, facts([1, 2]))).toBeNull()
})

it('offers only conditions that can be checked, with limits that hold now', () => {
  const bank = facts(
    [100, 100],
    [
      year(2024, { debt: null, dividendPerShare: 0 }),
      year(2025, { debt: null, dividendPerShare: 0 }),
    ],
  )
  const offered = offeredKinds(bank)
  expect(offered).not.toContain('debtToEquity')
  expect(offered).not.toContain('dividend')
  expect(offered).toContain('priceToEarnings')
  for (const kind of offered) {
    const condition = { kind, limit: suggestLimit(kind, bank), since: closeOf(1) }
    expect(judge(condition, bank, closeOf(1)).status, kind).toMatch(/holds|near/)
  }
})

it('offers only conditions about the price without yearly accounts, as for an ETF', () => {
  const offered = offeredKinds(
    facts(
      Array.from({ length: 250 }, () => 100),
      [],
    ),
  )
  expect(offered).toEqual(['priceAbove', 'priceBelow', 'trend', 'fall'])
  expect(offeredIdeas(offered)).toEqual(['rising'])
})
