import { describe, expect, it } from 'vitest'

import type { Market, Sector, Stock } from '@/lib/schemas/market-data'

import {
  assignSlots,
  choosePair,
  formatSelection,
  keepOneMarket,
  parseSelection,
  suggestCompanies,
} from './comparison'

describe('parseSelection', () => {
  it('reads the address it was shared as', () => {
    const symbols = ['NSE:M&M', 'NYSE:ACN']
    expect(parseSelection(formatSelection(symbols))).toEqual(symbols)
  })

  it('leaves out what is unusable, repeated or too much', () => {
    expect(parseSelection('nse:tcs, NSE:TCS,TCS,,<b>,NYSE:V')).toEqual(['NSE:TCS', 'NYSE:V'])
    expect(parseSelection('NYSE:A,NYSE:B,NYSE:C,NYSE:D,NYSE:E,NYSE:F')).toHaveLength(5)
    expect(parseSelection(undefined)).toEqual([])
    expect(parseSelection(5)).toEqual([])
  })
})

describe('keepOneMarket', () => {
  it('keeps the market of the first stock', () => {
    expect(keepOneMarket(['NYSE:V', 'NSE:TCS', 'NASDAQ:AAPL'])).toEqual({
      market: 'US',
      kept: ['NYSE:V', 'NASDAQ:AAPL'],
      others: ['NSE:TCS'],
    })
    expect(keepOneMarket([])).toEqual({ market: undefined, kept: [], others: [] })
  })
})

describe('choosePair', () => {
  it('takes the wanted stocks in their order, if both are compared', () => {
    expect(choosePair(['C', 'A'], ['A', 'B', 'C'])).toEqual(['C', 'A'])
    expect(choosePair(['C', 'D'], ['A', 'B', 'C'])).toEqual(['A', 'B'])
    expect(choosePair(['C'], ['A', 'B', 'C'])).toEqual(['A', 'B'])
  })

  it('needs two stocks', () => {
    expect(choosePair([], ['A'])).toBeNull()
  })
})

describe('assignSlots', () => {
  it('lets stocks keep their colour when another one leaves', () => {
    const before = assignSlots([], ['A', 'B', 'C'])
    expect(before).toEqual(['A', 'B', 'C', null, null])
    const after = assignSlots(before, ['B', 'C'])
    expect(after).toEqual([null, 'B', 'C', null, null])
    expect(assignSlots(after, ['B', 'C', 'D'])).toEqual(['D', 'B', 'C', null, null])
  })

  it('returns the same slots when nothing changed', () => {
    const slots = assignSlots([], ['A', 'B'])
    expect(assignSlots(slots, ['B', 'A'])).toBe(slots)
  })

  it('replaces all of them at once', () => {
    const full = assignSlots([], ['A', 'B', 'C', 'D', 'E'])
    expect(assignSlots(full, ['F', 'G'])).toEqual(['F', 'G', null, null, null])
  })
})

describe('suggestCompanies', () => {
  const stock = (symbol: string, market: Market, sector: Sector): Stock => ({
    type: 'stock',
    symbol,
    name: symbol,
    market,
    sector,
    sharesOutstanding: 1,
  })
  const tcs = stock('NSE:TCS', 'IN', 'Technology')
  const infosys = stock('NSE:INFY', 'IN', 'Technology')
  const bank = stock('NSE:SBIN', 'IN', 'Financials')
  const accenture = stock('NYSE:ACN', 'US', 'Technology')
  const all = [accenture, bank, infosys, tcs]

  it('takes the sector and market of the first stock', () => {
    expect(suggestCompanies([tcs], all)).toEqual([infosys])
  })

  it('leaves out stocks that are already compared', () => {
    expect(suggestCompanies([tcs, infosys], all)).toEqual([])
    expect(suggestCompanies([], all)).toEqual([])
  })
})
