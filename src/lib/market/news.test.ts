import { expect, it } from 'vitest'

import type { Candle } from '@/lib/schemas/market-data'
import { newsStorySchema } from '@/lib/schemas/news'

import { changeSinceStory, newsTiming, realNewsLinks } from './news'

const at = (time: string) => Date.parse(time)

it.each([
  // NSE trades from 09:15 to 15:30, which is 03:45 to 10:00 UTC
  ['IN', '2026-12-23T03:44:59Z', 'before'],
  ['IN', '2026-12-23T03:45:00Z', 'during'],
  ['IN', '2026-12-23T10:00:00Z', 'after'],
  // Already the next day in India
  ['IN', '2026-12-22T19:00:00Z', 'before'],
  ['IN', '2026-12-26T06:00:00Z', 'closed'],
  ['US', '2026-12-25T16:00:00Z', 'closed'],
  // An early close
  ['US', '2026-12-24T18:30:00Z', 'after'],
] as const)('%s at %s is "%s"', (market, time, timing) => {
  expect(newsTiming(at(time), market)).toBe(timing)
})

const candle = (date: string, close: number): Candle => ({
  time: at(`${date}T03:45:00Z`),
  open: close,
  high: close,
  low: close,
  close,
  volume: 0,
})
const candles = [candle('2026-12-21', 100), candle('2026-12-22', 80), candle('2026-12-23', 90)]

it('measures from the last close before the story', () => {
  const change = (time: string) => changeSinceStory(candles, at(time), 'IN')
  // During trading, that day's close is still to come
  expect(change('2026-12-22T06:00:00Z')).toBeCloseTo(-0.1)
  expect(change('2026-12-22T12:00:00Z')).toBeCloseTo(0.125)
  expect(change('2026-12-23T01:00:00Z')).toBeCloseTo(0.125)
  // No later session, or no earlier close
  expect(change('2026-12-23T12:00:00Z')).toBeNull()
  expect(change('2026-12-21T06:00:00Z')).toBeNull()
  expect(changeSinceStory([], at('2026-12-21T06:00:00Z'), 'IN')).toBeNull()
})

const query = ({ url }: { url: string }) => new URL(url).searchParams.get('q')

it('links to real news and filings of a company with safe addresses', () => {
  const [news, filings] = realNewsLinks({
    type: 'stock',
    symbol: 'NSE:M&M',
    name: 'Mahindra & Mahindra',
    market: 'IN',
  })
  expect(query(news!)).toBe('Mahindra & Mahindra stock')
  expect(new URL(filings!.url).searchParams.get('symbol')).toBe('M&M')
  const american = realNewsLinks({
    type: 'stock',
    symbol: 'NASDAQ:AAPL',
    name: 'Apple',
    market: 'US',
  })
  expect(new URL(american[1]!.url).searchParams.get('CIK')).toBe('AAPL')
})

it('links to news about an index, and about an ETF and what it follows', () => {
  const index = realNewsLinks({ type: 'index', symbol: 'SP:SPX', name: 'S&P 500', market: 'US' })
  expect(index.map(query)).toEqual(['S&P 500 index'])

  const spy = {
    type: 'etf',
    symbol: 'NYSE:SPY',
    name: 'SPDR S&P 500 ETF Trust',
    market: 'US',
  } as const
  expect(realNewsLinks(spy).map(query)).toEqual(['SPDR S&P 500 ETF Trust'])
  const companies = { companyCount: 500, weightsFrom: '2026-12-22', companies: [] }
  const tracks = { name: 'S&P 500', symbol: 'SP:SPX' }
  expect(realNewsLinks(spy, { tracks, companies, gold: null }).map(query)).toEqual([
    'SPDR S&P 500 ETF Trust',
    'S&P 500 index',
  ])

  const [own, gold] = realNewsLinks(
    { type: 'etf', symbol: 'NYSE:GLD', name: 'SPDR Gold Shares', market: 'US' },
    {
      tracks: { name: 'Price of gold in London', symbol: null },
      companies: null,
      gold: { gramsPerUnit: 2.852 },
    },
  )
  expect(query(own!)).toBe('SPDR Gold Shares ETF')
  expect(query(gold!)).toBe('Price of gold in London')
  expect(gold!.label).toBe('Google News about gold')
})

it('links to news about a trust, and to the filings of a US one', () => {
  const indian = { symbol: 'NSE:NXST', name: 'Nexus Select Trust', market: 'IN' } as const
  expect(realNewsLinks({ type: 'trust', ...indian }).map(query)).toEqual(['Nexus Select Trust'])
  const american = { symbol: 'NYSE:PLD', name: 'Prologis', market: 'US' } as const
  const [news, filings] = realNewsLinks({ type: 'trust', ...american })
  expect(query(news!)).toBe('Prologis REIT')
  expect(filings!.url).toContain('CIK=PLD')
})

it('accepts only web addresses for a story', () => {
  const story = {
    id: '1',
    title: 'A story',
    source: 'A source',
    publishedAt: 0,
    symbols: [],
    isSample: true,
  }
  const accepts = (url: string) => newsStorySchema.safeParse({ ...story, url }).success
  expect(accepts('https://example.com/a')).toBe(true)
  expect(accepts('javascript:alert(1)')).toBe(false)
  expect(accepts('/learn')).toBe(false)
})
