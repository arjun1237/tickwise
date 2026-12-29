import { describe, expect, it } from 'vitest'

import type { Instrument, Quote } from '@/lib/schemas/market-data'

import { rankInstruments, suggestInstruments } from './suggestions'

const quote = (symbol: string, values: Partial<Quote>): Quote => ({
  symbol,
  price: 100,
  previousClose: 100,
  open: 100,
  high: 100,
  low: 100,
  volume: 0,
  time: 0,
  ...values,
})
const stock = (symbol: string, sharesOutstanding = 1): Instrument => ({
  type: 'stock',
  symbol,
  name: symbol,
  market: 'IN',
  sector: 'Technology',
  sharesOutstanding,
})
const etf = (symbol: string): Instrument => ({ type: 'etf', symbol, name: symbol, market: 'IN' })
const symbolsOf = (instruments: Instrument[]) => instruments.map(({ symbol }) => symbol)

describe('rankInstruments', () => {
  it('puts the most valuable company first, whatever its price or volume', () => {
    const stocks = [stock('NSE:A', 10), stock('NSE:B', 500), stock('NSE:C', 30)]
    const quotes = [
      quote('NSE:A', { previousClose: 1000, volume: 9e9 }),
      quote('NSE:B', { previousClose: 100 }),
      quote('NSE:C', { previousClose: 1000 }),
    ]
    expect(symbolsOf(rankInstruments(stocks, quotes))).toEqual(['NSE:B', 'NSE:C', 'NSE:A'])
  })

  it('goes by the previous close, so the order is steady during the day', () => {
    const stocks = [stock('NSE:A'), stock('NSE:B')]
    const quotes = [
      quote('NSE:A', { previousClose: 101, price: 90 }),
      quote('NSE:B', { previousClose: 100, price: 110 }),
    ]
    expect(symbolsOf(rankInstruments(stocks, quotes))).toEqual(['NSE:A', 'NSE:B'])
  })

  it('puts the ETF with the most money traded first, not the most units', () => {
    const quotes = [
      quote('NSE:A', { price: 10, volume: 1000 }),
      quote('NSE:B', { price: 500, volume: 100 }),
    ]
    expect(symbolsOf(rankInstruments([etf('NSE:A'), etf('NSE:B')], quotes))).toEqual([
      'NSE:B',
      'NSE:A',
    ])
  })

  it('keeps the order before the first trade, and puts those without a quote last', () => {
    const etfs = [etf('NSE:A'), etf('NSE:B'), etf('NSE:C')]
    const quotes = [quote('NSE:C', {}), quote('NSE:B', {})]
    expect(symbolsOf(rankInstruments(etfs, quotes))).toEqual(['NSE:B', 'NSE:C', 'NSE:A'])
  })
})

describe('suggestInstruments', () => {
  const list = (letter: string, count: number) =>
    Array.from({ length: count }, (_, i) => stock(`NSE:${letter}${i + 1}`))
  const sizes = (lists: Instrument[][], exclude?: string[]) =>
    suggestInstruments(lists, exclude).map((group) => group.length)

  it.each([
    ['one type', [30], [5]],
    ['two types', [30, 7], [4, 4]],
    ['three types', [30, 7, 8], [3, 3, 2]],
    ['four types', [30, 3, 7, 8], [2, 2, 2, 2]],
    ['a type with few', [30, 1, 7], [4, 1, 3]],
    ['nothing', [0], []],
  ])('shares the rows out for %s', (_, counts, expected) => {
    expect(sizes(counts.map((count, i) => list('ABCD'[i]!, count)))).toEqual(expected)
  })

  it('takes the first of each type, in order', () => {
    const groups = suggestInstruments([list('A', 9), list('B', 1)])
    expect(groups.map(symbolsOf)).toEqual([
      ['NSE:A1', 'NSE:A2', 'NSE:A3', 'NSE:A4', 'NSE:A5'],
      ['NSE:B1'],
    ])
  })

  it('fills up with the next ones for those left out', () => {
    const groups = suggestInstruments([list('A', 7)], ['NSE:A1', 'NSE:A3'])
    expect(symbolsOf(groups[0]!)).toEqual(['NSE:A2', 'NSE:A4', 'NSE:A5', 'NSE:A6', 'NSE:A7'])
  })

  it('leaves out a type with nothing left', () => {
    expect(sizes([list('A', 1), list('B', 2)], ['NSE:A1'])).toEqual([2])
  })
})
