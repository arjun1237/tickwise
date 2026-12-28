import { describe, expect, it } from 'vitest'

import { sessionOn } from '@/lib/market/sessions'
import { yearRange } from '@/lib/market/ranges'
import {
  candleSchema,
  etfFactsSchema,
  etfProfileSchema,
  indexCompaniesSchema,
  marketYearSchema,
  quoteSchema,
  timeframeSchema,
} from '@/lib/schemas/market-data'

import { findInstrument, instruments } from '../fixtures'
import {
  candlesUntil,
  etfFactsAt,
  etfProfileAt,
  indexCompaniesAt,
  marketYearAt,
  quoteAt,
} from './prices'

const reliance = findInstrument('NSE:RELIANCE')!
const apple = findInstrument('NASDAQ:AAPL')!
const niftyBees = findInstrument('NSE:NIFTYBEES')!
const session = sessionOn('2026-12-23', 'IN')
const midSession = session.open + 2 * 3_600_000 + 37_000

describe('marketYearAt', () => {
  it.each([reliance, apple, niftyBees])(
    'agrees with the daily candles of $symbol',
    async (stock) => {
      const now = sessionOn('2026-12-23', stock.market).open + 3_600_000
      const { times, stocks: years } = marketYearSchema.parse(
        await marketYearAt([stock], stock.market, now),
      )
      const { closes, low, high } = years[0]!
      const candles = candlesUntil(stock, '1D', times.length + 1, now)
      expect(times).toEqual(candles.slice(0, -1).map(({ time }) => time))
      expect(closes).toEqual(candles.slice(0, -1).map(({ close }) => close))
      // Today's prices aren't in it yet
      const quote = quoteAt(stock, now)
      expect(closes.at(-1)).toBe(quote.previousClose)
      expect(yearRange(candles)).toMatchObject({
        low: Math.min(low, quote.low),
        high: Math.max(high, quote.high),
      })
      expect(yearRange(candles)!.change).not.toBeNull()
    },
  )
})

describe('quoteAt', () => {
  it('gives a valid quote for every stock', () => {
    for (const stock of instruments) {
      const quote = quoteSchema.parse(quoteAt(stock, midSession))
      expect(quote.low).toBeLessThanOrEqual(Math.min(quote.price, quote.open))
      expect(quote.high).toBeGreaterThanOrEqual(Math.max(quote.price, quote.open))
    }
  })

  it('never shrinks the day range or volume as the session goes on', () => {
    let previous = quoteAt(reliance, session.open)
    const prices = new Set<number>()
    for (let now = session.open; now <= session.close; now += 5_000) {
      const quote = quoteAt(reliance, now)
      expect(quote.high).toBeGreaterThanOrEqual(previous.high)
      expect(quote.low).toBeLessThanOrEqual(previous.low)
      expect(quote.volume).toBeGreaterThanOrEqual(previous.volume)
      prices.add(quote.price)
      previous = quote
    }
    expect(prices.size).toBeGreaterThan(50)
  })

  it('stays at the close while the market is shut', () => {
    const atClose = quoteAt(reliance, session.close)
    expect(quoteAt(reliance, session.close + 5 * 3_600_000)).toEqual(atClose)
  })

  it('reports no volume for an index', () => {
    expect(quoteAt(findInstrument('NSE:NIFTY')!, midSession).volume).toBe(0)
  })

  it('has no candle on a holiday', () => {
    const [before, after] = candlesUntil(reliance, '1D', 2, sessionOn('2026-12-28', 'IN').close)
    expect(before!.time).toBe(sessionOn('2026-12-24', 'IN').open)
    expect(after!.time).toBe(sessionOn('2026-12-28', 'IN').open)
  })

  it('starts the next day from the last close', () => {
    const nextDay = sessionOn('2026-12-24', 'IN').open
    expect(quoteAt(reliance, nextDay).previousClose).toBe(quoteAt(reliance, session.close).price)
  })

  it('matches the base price on the anchor date', () => {
    for (const stock of instruments) {
      const { close } = sessionOn('2026-12-01', stock.market)
      expect(quoteAt(stock, close).price).toBeCloseTo(stock.basePrice, 1)
    }
  })
})

describe('indexCompaniesAt', () => {
  const indices = instruments.filter(({ type }) => type === 'index')

  it.each(indices)('gives valid weights for $name, largest first', (index) => {
    const { open } = sessionOn('2026-12-23', index.market)
    const { companies, companyCount, weightsFrom } = indexCompaniesSchema.parse(
      indexCompaniesAt(index, open),
    )
    const weights = companies.map(({ weight }) => weight)
    expect(weights).toEqual(weights.toSorted((a, b) => b - a))
    expect(weights.reduce((sum, weight) => sum + weight, 0)).toBeLessThan(1)
    expect(companies.length).toBeLessThanOrEqual(companyCount)
    expect(weightsFrom).toBe('2026-12-22')
  })

  // Otherwise the page would say that companies nobody can see moved the index
  it.each(indices)('explains the moves of $name by its companies', (index) => {
    const { open, close } = sessionOn('2026-12-23', index.market)
    for (let now = open; now <= close; now += 30 * 60_000) {
      const { companies } = indexCompaniesAt(index, now)!
      const change = (symbol: string) => {
        const { price, previousClose } = quoteAt(findInstrument(symbol)!, now)
        return price / previousClose - 1
      }
      const covered = companies.reduce((sum, { weight }) => sum + weight, 0)
      const explained = companies.reduce(
        (sum, { symbol, weight }) => sum + weight * change(symbol),
        0,
      )
      const others = (change(index.symbol) - explained) / (1 - covered)
      expect(Math.abs(others)).toBeLessThan(0.035)
    }
  })

  it('has nothing for a stock', () => {
    expect(indexCompaniesAt(reliance, midSession)).toBeUndefined()
  })
})

describe('ETFs', () => {
  const etfs = instruments.filter(({ type }) => type === 'etf')
  const close = sessionOn('2026-12-23', 'IN').close

  it.each(etfs)('gives a valid profile for $name', (etf) => {
    const { open } = sessionOn('2026-12-23', etf.market)
    const profile = etfProfileSchema.parse(etfProfileAt(etf, open))
    // Holds one or the other
    expect(profile.companies === null).toBe(profile.gold !== null)
  })

  it('holds the companies of its index, and links to the index only if it has a page', () => {
    const nifty = etfProfileAt(findInstrument('NSE:NIFTYBEES')!, midSession)!
    const { companies } = indexCompaniesAt(findInstrument('NSE:NIFTY')!, midSession)!
    expect(nifty.companies!.companies).toEqual(companies)
    expect(nifty.tracks.symbol).toBe('NSE:NIFTY')
    expect(etfProfileAt(findInstrument('NASDAQ:QQQ')!, midSession)!.tracks).toEqual({
      name: 'Nasdaq-100',
      symbol: null,
    })
  })

  it('sums up each profile for a whole list', () => {
    const facts = etfs.map((etf) => etfFactsSchema.parse(etfFactsAt(etf, midSession)))
    const holds = (symbol: string) => facts.find((fund) => fund.symbol === symbol)!.holds
    expect(['NSE:NIFTYBEES', 'NSE:BANKBEES', 'NSE:ITBEES', 'NYSE:GLD'].map(holds)).toEqual([
      'manySectors',
      'oneSector',
      'oneSector',
      'gold',
    ])
    for (const { symbol, companies } of facts) {
      const profile = etfProfileAt(findInstrument(symbol)!, midSession)!
      expect(companies?.largestWeight).toBe(profile.companies?.companies[0]!.weight)
      expect(companies?.companyCount).toBe(profile.companies?.companyCount)
    }
    expect(etfFactsAt(reliance, midSession)).toBeUndefined()
  })

  it('moves like its index during the day', () => {
    const change = (symbol: string, now: number) => {
      const { price, previousClose } = quoteAt(findInstrument(symbol)!, now)
      return price / previousClose - 1
    }
    for (let now = session.open; now <= session.close; now += 30 * 60_000) {
      const index = change('NSE:NIFTY', now)
      expect(change('NSE:NIFTYBEES', now)).toBeCloseTo(index, 3)
      expect(change('NSE:SBINIFTY50', now)).toBeCloseTo(index, 3)
    }
  })

  it('falls behind what it follows by its fee', () => {
    const growth = (symbol: string) => {
      const etf = findInstrument(symbol)!
      const candles = candlesUntil(etf, '1D', 1500, close)
      const years = (candles.at(-1)!.time - candles[0]!.time) / (365 * 86_400_000)
      return (candles.at(-1)!.close / candles[0]!.close) ** (1 / years)
    }
    // Both hold gold, at 0.81% and 0.59% a year
    expect(1 - growth('NSE:GOLDBEES') / growth('NSE:HDFCGOLD')).toBeCloseTo(0.0022, 3)
  })

  it('has nothing for a stock', () => {
    expect(etfProfileAt(reliance, midSession)).toBeUndefined()
  })
})

describe('candlesUntil', () => {
  it.each(timeframeSchema.options)(
    '%s candles are valid, in order and agree with the quote',
    (tf) => {
      const candles = candlesUntil(reliance, tf, 100, midSession)
      expect(candles).toHaveLength(100)
      candles.forEach((candle, i) => {
        candleSchema.parse(candle)
        expect(candle.high).toBeGreaterThanOrEqual(Math.max(candle.open, candle.close))
        expect(candle.low).toBeLessThanOrEqual(Math.min(candle.open, candle.close))
        if (i > 0) expect(candle.time).toBeGreaterThan(candles[i - 1]!.time)
      })
      expect(candles.at(-1)!.close).toBe(quoteAt(reliance, midSession).price)
    },
  )

  it('agrees with the quote on the day so far', () => {
    const quote = quoteAt(apple, sessionOn('2026-12-23', 'US').open + 5_000_000)
    const [day] = candlesUntil(apple, '1D', 1, sessionOn('2026-12-23', 'US').open + 5_000_000)
    expect(day).toMatchObject({
      open: quote.open,
      high: quote.high,
      low: quote.low,
      close: quote.price,
      volume: quote.volume,
    })
  })

  it('does not change finished candles later', () => {
    const before = candlesUntil(reliance, '1D', 50, session.close)
    const after = candlesUntil(reliance, '1D', 51, sessionOn('2026-12-24', 'IN').close)
    expect(after.slice(0, 50)).toEqual(before)
  })
})
