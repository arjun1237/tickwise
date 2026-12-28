import { expect, it } from 'vitest'

import { indicatorSchema } from '@/lib/schemas/chart'

import { abbreviations, allTerms, explain, otherAbbreviations } from './glossary'

it('returns terms in the order asked for, with their id', () => {
  expect(explain('rsi', 'candle').map(({ id }) => id)).toEqual(['rsi', 'candle'])
})

it('lists no abbreviation twice', () => {
  const all = [...abbreviations, ...otherAbbreviations].map(({ short }) => short)
  expect(new Set(all).size).toBe(all.length)
})

it('lists the abbreviations of the terms with what they stand for', () => {
  expect(abbreviations).toContainEqual({ short: 'P/E ratio', full: 'Price-to-earnings ratio' })
  expect(abbreviations).toContainEqual({ short: 'RSI', full: 'Relative strength index' })
  // Not all in capitals
  expect(abbreviations).toContainEqual({
    short: 'InvIT',
    full: 'Infrastructure investment trust',
  })
})

it('explains every indicator', () => {
  const ids = allTerms.map(({ id }) => id)
  const missing = indicatorSchema.options.filter((id) => !ids.includes(id.replace(/\d+$/, '')))
  expect(missing).toEqual([])
})
