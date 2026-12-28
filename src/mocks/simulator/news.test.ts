import { beforeAll, expect, it, vi } from 'vitest'

import { newsStorySchema } from '@/lib/schemas/news'

import { etfs, instruments } from '../fixtures'
import { marketNewsAt, newsAboutAt } from './news'
import { indexCompaniesAt } from './prices'

const now = Date.parse('2026-12-24T06:00:00Z')

beforeAll(() => {
  vi.stubGlobal('location', { origin: 'http://localhost:3000' })
})

it('gives every company, index and ETF five different sample stories, newest first', () => {
  for (const { symbol } of instruments) {
    const stories = newsAboutAt(symbol, now)!.map((story) => newsStorySchema.parse(story))
    expect(new Set(stories.map(({ title }) => title)).size).toBe(5)
    expect(stories.every(({ isSample, publishedAt }) => isSample && publishedAt <= now)).toBe(true)
    expect(stories).toEqual(stories.toSorted((a, b) => b.publishedAt - a.publishedAt))
  }
  expect(newsAboutAt('NSE:UNKNOWN', now)).toBeUndefined()
})

const indices = instruments.filter(({ type }) => type === 'index')

it('tells an index apart from its largest companies', () => {
  for (const index of indices) {
    const about = newsAboutAt(index.symbol, now)!.map(({ symbols }) => symbols[0]!)
    expect(about.filter((symbol) => symbol === index.symbol)).toHaveLength(3)
    const largest = indexCompaniesAt(index, now)!.companies.slice(0, 5)
    const companies = about.filter((symbol) => symbol !== index.symbol)
    expect(new Set(companies).size).toBe(2)
    expect(largest.map(({ symbol }) => symbol)).toEqual(expect.arrayContaining(companies))
  }
})

it('gives an ETF stories about itself and what it follows', () => {
  for (const { symbol } of etfs) {
    const own = newsAboutAt(symbol, now)!.filter(({ symbols }) => symbols.includes(symbol))
    expect(own).toHaveLength(2)
  }
  const about = (symbol: string) => newsAboutAt(symbol, now)!.flatMap(({ symbols }) => symbols)
  expect(about('NYSE:SPY')).toContain('SP:SPX')
  // Tickwise has no page for this index
  expect(about('NASDAQ:QQQ')).not.toContain('NASDAQ:NDX')
  const gold = newsAboutAt('NYSE:GLD', now)!.filter(({ symbols }) => symbols.length === 0)
  expect(gold).toHaveLength(3)
  expect(gold.every(({ title }) => /gold/i.test(title))).toBe(true)
})

it.each(['IN', 'US'] as const)('mixes market and company stories in %s', (market) => {
  const stories = marketNewsAt(market, now)
  expect(stories).toHaveLength(5)
  expect(stories.filter(({ symbols }) => symbols.length > 0)).toHaveLength(2)
  expect(new Set(stories.map(({ id }) => id)).size).toBe(5)
})

it('never changes a story once it is out', () => {
  const earlier = newsAboutAt('NSE:TCS', now - 4 * 86_400_000)!
  const all = newsAboutAt('NSE:TCS', now)!
  for (const story of all.filter(({ publishedAt }) => publishedAt <= now - 4 * 86_400_000)) {
    expect(earlier).toContainEqual(story)
  }
})
