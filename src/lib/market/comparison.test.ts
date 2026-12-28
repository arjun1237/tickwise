import { describe, expect, it } from 'vitest'

import type {
  Etf,
  EtfFacts,
  Market,
  Sector,
  Stock,
  Trust,
  TrustFacts,
  TrustHolding,
} from '@/lib/schemas/market-data'

import {
  assignSlots,
  choosePair,
  formatSelection,
  parseSelection,
  sortSelection,
  suggestCompanies,
  suggestEtfs,
  suggestTrusts,
} from './comparison'

const stock = (symbol: string, market: Market, sector: Sector = 'Technology'): Stock => ({
  type: 'stock',
  symbol,
  name: symbol,
  market,
  sector,
  sharesOutstanding: 1,
})
const etf = (symbol: string, market: Market): Etf => ({ type: 'etf', symbol, name: symbol, market })
const trust = (symbol: string, market: Market, kind: Trust['kind'] = 'reit'): Trust => ({
  type: 'trust',
  symbol,
  name: symbol,
  market,
  kind,
})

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

describe('sortSelection', () => {
  const covered = [
    stock('NYSE:V', 'US'),
    stock('NASDAQ:AAPL', 'US'),
    stock('NSE:TCS', 'IN'),
    etf('NYSE:SPY', 'US'),
    etf('NYSE:VOO', 'US'),
    etf('NSE:ITBEES', 'IN'),
    trust('NSE:EMBASSY', 'IN'),
    trust('NSE:INDIGRID', 'IN', 'invit'),
    trust('NYSE:PLD', 'US'),
  ]

  it('keeps the market and the type of the first one', () => {
    expect(
      sortSelection(['NYSE:V', 'NSE:TCS', 'NYSE:SPY', 'NASDAQ:AAPL', 'NSE:ITBEES'], covered),
    ).toEqual({
      kept: ['NYSE:V', 'NASDAQ:AAPL'],
      unknown: [],
      otherMarket: ['NSE:TCS', 'NSE:ITBEES'],
      otherType: ['NYSE:SPY'],
    })
    expect(sortSelection(['NYSE:VOO', 'NYSE:V', 'NYSE:SPY'], covered)).toMatchObject({
      kept: ['NYSE:VOO', 'NYSE:SPY'],
      otherType: ['NYSE:V'],
    })
  })

  it('compares REITs with InvITs of one market, but with nothing else', () => {
    expect(
      sortSelection(['NSE:EMBASSY', 'NSE:INDIGRID', 'NYSE:PLD', 'NSE:TCS', 'NSE:ITBEES'], covered),
    ).toEqual({
      kept: ['NSE:EMBASSY', 'NSE:INDIGRID'],
      unknown: [],
      otherMarket: ['NYSE:PLD'],
      otherType: ['NSE:TCS', 'NSE:ITBEES'],
    })
  })

  it("doesn't let an unknown one decide", () => {
    expect(sortSelection(['NSE:NIFTY', 'NYSE:SPY'], covered)).toEqual({
      kept: ['NYSE:SPY'],
      unknown: ['NSE:NIFTY'],
      otherMarket: [],
      otherType: [],
    })
    expect(sortSelection([], covered).kept).toEqual([])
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

describe('suggestEtfs', () => {
  const [spy, voo, qqq, itbees] = [
    etf('NYSE:SPY', 'US'),
    etf('NYSE:VOO', 'US'),
    etf('NASDAQ:QQQ', 'US'),
    etf('NSE:ITBEES', 'IN'),
  ]
  const all = [spy, voo, qqq, itbees]
  const fact = (symbol: string, name: string): EtfFacts => ({
    symbol,
    tracks: { name, symbol: null },
    yearlyFee: 0.001,
    holds: 'manySectors',
    companies: null,
  })
  const facts = [
    fact('NYSE:SPY', 'S&P 500'),
    fact('NYSE:VOO', 'S&P 500'),
    fact('NASDAQ:QQQ', 'Nasdaq-100'),
  ]

  it('takes the ones that follow the same index first', () => {
    expect(suggestEtfs([spy], all, facts)).toEqual({ follows: 'S&P 500', etfs: [voo] })
  })

  it('then takes others of the same market', () => {
    expect(suggestEtfs([spy, voo], all, facts)).toEqual({ follows: null, etfs: [qqq] })
    expect(suggestEtfs([qqq], all, facts)).toEqual({ follows: null, etfs: [spy, voo] })
    // Two funds without figures don't follow the same thing
    expect(suggestEtfs([spy], all, [])).toEqual({ follows: null, etfs: [voo, qqq] })
    expect(suggestEtfs([], all, facts)).toEqual({ follows: null, etfs: [] })
  })
})

describe('suggestTrusts', () => {
  const [embassy, mindspace, indigrid, prologis] = [
    trust('NSE:EMBASSY', 'IN'),
    trust('NSE:MINDSPACE', 'IN'),
    trust('NSE:INDIGRID', 'IN', 'invit'),
    trust('NYSE:PLD', 'US'),
  ]
  const all = [embassy, mindspace, indigrid, prologis]
  const fact = (symbol: string, owns: TrustHolding | null): TrustFacts => ({
    symbol,
    owns,
    payoutsPerYear: 4,
    payouts: [],
  })
  const facts = [
    fact('NSE:EMBASSY', 'offices'),
    fact('NSE:MINDSPACE', 'offices'),
    fact('NSE:INDIGRID', 'powerLines'),
  ]

  it('takes the ones that own the same first', () => {
    expect(suggestTrusts([embassy], all, facts)).toEqual({ owns: 'offices', trusts: [mindspace] })
  })

  it('then takes others of the same market, REITs or InvITs', () => {
    expect(suggestTrusts([embassy, mindspace], all, facts)).toEqual({
      owns: null,
      trusts: [indigrid],
    })
    expect(suggestTrusts([indigrid], all, [])).toEqual({ owns: null, trusts: [embassy, mindspace] })
    expect(suggestTrusts([], all, facts)).toEqual({ owns: null, trusts: [] })
  })
})
