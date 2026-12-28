import { describe, expect, it } from 'vitest'

import type { StockYear } from '@/lib/market/past-year'
import type { Trust, TrustFacts, TrustPayout } from '@/lib/schemas/market-data'
import type { Company } from '@/lib/valuation/peers'

import { measureEtfs, measureMarket, measureTrusts } from './measure'

const DAY = 86_400_000
const DAYS = 400

const listed = (name: string, price: number, closes: number[], pe: number | null = 20) => {
  const stock = {
    type: 'stock' as const,
    symbol: `NSE:${name}`,
    name,
    market: 'IN' as const,
    sector: 'Energy' as const,
    sharesOutstanding: 10,
  }
  const row: StockYear = {
    stock,
    quote: {
      symbol: stock.symbol,
      price,
      previousClose: closes.at(-1)!,
      open: price,
      high: price,
      low: price,
      volume: 1,
      time: DAYS * DAY,
    },
    closes,
    low: 80,
    high: 125,
  }
  const company: Company = {
    symbol: stock.symbol,
    stock,
    value: 1000, // Loaded at a price of 100
    ratios: {
      priceToEarnings: pe,
      returnOnEquity: 0.2,
      debtToEquity: null,
      earningsGrowth: 0.1,
      dividendYield: 0.02,
    },
    yearChange: 0,
    profitRises: { risen: 6, years: 10 },
  }
  return { row, company }
}
const measure = (...list: ReturnType<typeof listed>[]) =>
  measureMarket(
    list.map(({ row }) => row),
    list.map(({ company }) => company),
    {
      today: DAYS * DAY,
      times: list[0]!.row.closes.map((_, i) => (DAYS - list[0]!.row.closes.length + i) * DAY),
    },
  )
const flat = Array.from({ length: 390 }, () => 100)

describe('measureMarket', () => {
  it('moves figures that depend on the price along with it', () => {
    const { values } = measure(listed('A', 110, flat))[0]!
    expect(values.marketCap).toBeCloseTo(1100)
    expect(values.priceToEarnings).toBeCloseTo(22)
    expect(values.dividendYield).toBeCloseTo(0.02 / 1.1)
    expect(values.today).toBeCloseTo(0.1)
    expect(values.month).toBeCloseTo(0.1)
    expect(values.year).toBeCloseTo(0.1)
  })

  it('measures from the high, the low and the averages with today included', () => {
    const { values } = measure(listed('A', 110, flat))[0]!
    expect(values.belowHigh).toBeCloseTo(1 - 110 / 125)
    expect(values.aboveLow).toBeCloseTo(110 / 80 - 1)
    expect(values.average50).toBeCloseTo(110 / 100.2 - 1)
    expect(values.average200).toBeCloseTo(110 / 100.05 - 1)
    expect(values.rsi).toBe(100)
    expect(values.macd).toBe(1)
    expect(measure(listed('A', 130, flat))[0]!.values.belowHigh).toBe(0)
  })

  it('compares the P/E with the sector, if enough companies have one', () => {
    const three = [listed('A', 100, flat, 10), listed('B', 100, flat), listed('C', 100, flat, 40)]
    expect(measure(...three).map(({ values }) => values.sectorPremium)).toEqual([-0.5, 0, 1])
    const withLoss = [...three.slice(0, 2), listed('C', 100, flat, null)]
    expect(measure(...withLoss).map(({ values }) => values.sectorPremium)).toEqual([
      null,
      null,
      null,
    ])
  })

  it('leaves out what a short history cannot tell', () => {
    const { values } = measure(listed('NEW', 110, flat.slice(0, 60)))[0]!
    expect(values.year).toBeNull()
    expect(values.average200).toBeNull()
    expect(values.average50).not.toBeNull()
  })
})

describe('measureEtfs', () => {
  const { row } = listed('FUND', 110, flat)
  const etf = { type: 'etf', symbol: 'NSE:FUND', name: 'Fund', market: 'IN' } as const
  const facts = {
    symbol: etf.symbol,
    tracks: { name: 'Gold', symbol: null },
    yearlyFee: 0.005,
    holds: 'gold',
    companies: null,
  } as const
  const { closes, low, high } = row
  const year = {
    today: DAYS * DAY,
    times: closes.map((_, i) => (DAYS - closes.length + i) * DAY),
    stocks: [{ symbol: etf.symbol, closes, low, high }],
  }

  it('has the price figures of a stock, and those of the fund', () => {
    const [fund] = measureEtfs([{ etf, quote: row.quote }], [facts], year)
    const [stock] = measure(listed('FUND', 110, flat))
    expect(fund).toMatchObject({ group: 'gold', about: 'Gold' })
    expect(fund!.values).toMatchObject({
      yearlyFee: 0.005,
      companyCount: null,
      largestWeight: null,
    })
    expect(fund!.values.average200).toBe(stock!.values.average200)
    expect(fund!.values).not.toHaveProperty('marketCap')
  })

  it('leaves out a fund without details', () => {
    expect(measureEtfs([{ etf, quote: row.quote }], [], year)).toEqual([])
  })
})

describe('measureTrusts', () => {
  const { row } = listed('TRUST', 200, flat)
  const quote = { ...row.quote, time: Date.parse('2026-12-28T06:00:00Z') }
  const trust: Trust = {
    type: 'trust',
    kind: 'reit',
    symbol: 'NSE:TRUST',
    name: 'Trust',
    market: 'IN',
  }
  /** 4 a quarter, of which 1 is the investor's own money unless the split isn't known */
  const pay = (exDate: string, isKnown = true): TrustPayout => ({
    exDate,
    amount: 4,
    parts: isKnown
      ? [
          { kind: 'dividend', amount: 3 },
          { kind: 'ownMoney', amount: 1 },
        ]
      : null,
  })
  const quarters = ['2026-02-05', '2026-05-05', '2026-08-05', '2026-11-05']
  const { closes, low, high } = row
  const year = {
    today: DAYS * DAY,
    times: closes.map((_, i) => (DAYS - closes.length + i) * DAY),
    stocks: [{ symbol: trust.symbol, closes, low, high }],
  }
  const measured = (payouts: TrustPayout[], change: Partial<Trust> = {}, history = year) => {
    const facts: TrustFacts = { symbol: trust.symbol, owns: 'offices', payoutsPerYear: 4, payouts }
    return measureTrusts([{ trust: { ...trust, ...change }, quote }], [facts], history)[0]!
  }

  it('has the yield at the live price, with and without own money', () => {
    const one = measured(quarters.map((date) => pay(date)))
    expect(one).toMatchObject({ group: 'offices', about: 'REIT · Offices' })
    expect(one.values.payoutYield).toBeCloseTo(0.08)
    expect(one.values.ownMoney).toBeCloseTo(0.25)
    expect(one.values.earnedYield).toBeCloseTo(0.06)
    expect(one.values.average200).not.toBeNull()
    expect(one.values).not.toHaveProperty('dividendYield')
  })

  it('has no yield with less than a year of payouts, but knows what they were made of', () => {
    expect(measured(quarters.slice(2).map((date) => pay(date))).values).toMatchObject({
      payoutYield: null,
      earnedYield: null,
      ownMoney: 0.25,
    })
  })

  it('knows nothing about payouts of a trust that has not paid yet, or stopped', () => {
    const unknown = { payoutYield: null, earnedYield: null, ownMoney: null }
    expect(measured([]).values).toMatchObject(unknown)
    const old = ['2024-02-05', '2024-05-06', '2024-08-05', '2024-11-05'].map((date) => pay(date))
    expect(measured(old).values).toMatchObject(unknown)
  })

  it('takes the split of the last known year, and leaves it out if there is none', () => {
    const before = ['2025-03-05', '2025-06-05', '2025-09-05', '2025-12-04'].map((date) => pay(date))
    const recent = quarters.map((date) => pay(date, false))
    const us = { symbol: trust.symbol, market: 'US' as const }
    expect(measured([...before, ...recent], us).values.ownMoney).toBeCloseTo(0.25)
    const { values } = measured(recent, us)
    expect(values.payoutYield).toBeCloseTo(0.08)
    expect(values).toMatchObject({ ownMoney: null, earnedYield: null })
  })

  it('keeps a trust without a year of prices, but not one without details', () => {
    const { values } = measured(
      quarters.map((date) => pay(date)),
      {},
      { ...year, stocks: [] },
    )
    expect(values.payoutYield).toBeCloseTo(0.08)
    expect(values.today).toBeCloseTo(1)
    expect(values.year).toBeUndefined()
    expect(measureTrusts([{ trust, quote }], [], year)).toEqual([])
  })
})
