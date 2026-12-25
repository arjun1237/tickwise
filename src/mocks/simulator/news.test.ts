import { beforeAll, expect, it, vi } from 'vitest'

import { newsStorySchema } from '@/lib/schemas/news'

import { stocks } from '../fixtures'
import { companyNewsAt, marketNewsAt } from './news'

const now = Date.parse('2026-12-24T06:00:00Z')

beforeAll(() => {
  vi.stubGlobal('location', { origin: 'http://localhost:3000' })
})

it('gives every company five different sample stories, newest first', () => {
  for (const { symbol } of stocks) {
    const stories = companyNewsAt(symbol, now)!.map((story) => newsStorySchema.parse(story))
    expect(new Set(stories.map(({ title }) => title)).size).toBe(5)
    expect(stories.every(({ isSample, publishedAt }) => isSample && publishedAt <= now)).toBe(true)
    expect(stories).toEqual(stories.toSorted((a, b) => b.publishedAt - a.publishedAt))
  }
  expect(companyNewsAt('NSE:NIFTY', now)).toBeUndefined()
})

it.each(['IN', 'US'] as const)('mixes market and company stories in %s', (market) => {
  const stories = marketNewsAt(market, now)
  expect(stories).toHaveLength(5)
  expect(stories.filter(({ symbols }) => symbols.length > 0)).toHaveLength(2)
  expect(new Set(stories.map(({ id }) => id)).size).toBe(5)
})

it('never changes a story once it is out', () => {
  const earlier = companyNewsAt('NSE:TCS', now - 4 * 86_400_000)!
  const all = companyNewsAt('NSE:TCS', now)!
  for (const story of all.filter(({ publishedAt }) => publishedAt <= now - 4 * 86_400_000)) {
    expect(earlier).toContainEqual(story)
  }
})
