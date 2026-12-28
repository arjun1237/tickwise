import { describe, expect, it } from 'vitest'

import type { StockYear } from '@/lib/market/past-year'
import type { Company } from '@/lib/valuation/peers'

import { measureEtfs, measureMarket } from './measure'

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
