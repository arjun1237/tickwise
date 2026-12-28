import { describe, expect, it } from 'vitest'

import type { EtfHolding, Sector } from '@/lib/schemas/market-data'

import {
  changesSince,
  matches,
  readScreen,
  runScreen,
  sortMeasured,
  spreadOf,
  tightest,
  type Filter,
  type Measured,
  type Screen,
  type Values,
} from './filters'

const stock = (name: string, values: Partial<Values>, sector: Sector = 'Energy'): Measured => ({
  instrument: {
    type: 'stock',
    symbol: `NSE:${name}`,
    name,
    market: 'IN',
    sector,
    sharesOutstanding: 1,
  },
  group: sector,
  about: sector,
  price: 100,
  values,
})
const etf = (name: string, group: EtfHolding | null, values: Partial<Values> = {}): Measured => ({
  instrument: { type: 'etf', symbol: `NSE:${name}`, name, market: 'IN' },
  group,
  about: 'NIFTY 50',
  price: 100,
  values,
})
const names = (list: Measured[]) => list.map((measured) => measured.instrument.name)
const screen = (...filters: Filter[]): Screen => ({ type: 'stock', groups: [], filters })

const passesWith = (filter: Filter, value: number | null) =>
  matches(screen(filter), stock('A', { [filter.kind]: value }))

describe('matches', () => {
  it('includes the limits themselves', () => {
    const between: Filter = { kind: 'rsi', min: 30, max: 50 }
    expect([29.9, 30, 50, 50.1].map((value) => passesWith(between, value))).toEqual([
      false,
      true,
      true,
      false,
    ])
  })

  it('compares figures as they are shown', () => {
    const filter: Filter = { kind: 'returnOnEquity', min: 0.15 }
    expect(passesWith(filter, 0.1496)).toBe(true)
    expect(passesWith(filter, 0.1494)).toBe(false)
  })

  it('leaves out a missing figure, unless the filter has no limit', () => {
    expect(passesWith({ kind: 'priceToEarnings', max: 20 }, null)).toBe(false)
    expect(passesWith({ kind: 'priceToEarnings' }, null)).toBe(true)
  })

  it('never counts a stock as both above and below its signal', () => {
    for (const value of [-1, 0, 1]) {
      const [above, below] = [{ min: 0 }, { max: 0 }].map((limit) =>
        passesWith({ kind: 'macd', ...limit }, value),
      )
      expect(above).toBe(!below)
    }
  })

  it('takes stocks from any of the sectors', () => {
    const inEnergy = stock('A', {})
    expect(matches({ ...screen(), groups: ['Technology', 'Energy'] }, inEnergy)).toBe(true)
    expect(matches({ ...screen(), groups: ['Technology'] }, inEnergy)).toBe(false)
  })

  it('finds an ETF that holds something else only without a choice', () => {
    const bonds = etf('BONDS', null)
    expect(matches({ type: 'etf', groups: [], filters: [] }, bonds)).toBe(true)
    expect(matches({ type: 'etf', groups: ['gold', 'manySectors'], filters: [] }, bonds)).toBe(
      false,
    )
  })

  it('compares a fee in full, as it is shown', () => {
    const spy = etf('SPY', 'manySectors', { yearlyFee: 0.000945 })
    const upTo = (max: number): Screen => ({
      type: 'etf',
      groups: [],
      filters: [{ kind: 'yearlyFee', max }],
    })
    expect([0.0009, 0.001].map((max) => matches(upTo(max), spy))).toEqual([false, true])
  })
})

describe('runScreen', () => {
  const market = [
    stock('BOTH', { priceToEarnings: 15, returnOnEquity: 0.2 }),
    stock('CLOSE', { priceToEarnings: 20.5, returnOnEquity: 0.2 }),
    stock('FAR', { priceToEarnings: 60, returnOnEquity: 0.2 }),
    stock('LOSS', { priceToEarnings: null, returnOnEquity: 0.2 }),
    stock('WEAK', { priceToEarnings: 10, returnOnEquity: 0.02 }, 'Technology'),
  ]
  const filters: Filter[] = [
    { kind: 'priceToEarnings', max: 20 },
    { kind: 'returnOnEquity', min: 0.15 },
  ]
  const result = runScreen(screen(...filters), market)

  it('tells what each filter does to the result', () => {
    expect(names(result.matches)).toEqual(['BOTH'])
    expect(result.effects.map(({ passing, without }) => [passing, without])).toEqual([
      [2, 4],
      [4, 2],
    ])
    expect(tightest(result)).toEqual({ index: 0, without: 4 })
  })

  it('names the stocks that lack a figure', () => {
    expect(result.effects.map(({ missing }) => missing.map(({ name }) => name))).toEqual([
      ['LOSS'],
      [],
    ])
  })

  it('finds stocks that fail a single filter and only just', () => {
    expect(result.nearMisses.map(({ measured, filter }) => [measured.instrument.name, filter.kind]))
      .toEqual([['CLOSE', 'priceToEarnings']]) // prettier-ignore
    expect(runScreen(screen(...filters.slice(0, 1)), market).nearMisses).toEqual([])
  })

  it('counts what the sectors leave out', () => {
    const inTechnology = runScreen({ ...screen(...filters), groups: ['Technology'] }, market)
    expect([inTechnology.matches.length, inTechnology.withoutGroups]).toEqual([0, 1])
  })

  it('blames no filter if removing one is not enough', () => {
    const impossible = runScreen(screen({ kind: 'rsi', min: 50 }, { kind: 'year', min: 0 }), market)
    expect(tightest(impossible)).toBeNull()
  })
})

it('describes what is usual in a market', () => {
  const market = [10, 20, 30, 40, null].map((rsi, i) => stock(`S${i}`, { rsi }))
  expect(spreadOf('rsi', market)).toEqual({
    lowest: 10,
    lower: 17.5,
    middle: 25,
    upper: 32.5,
    highest: 40,
  })
  expect(spreadOf('year', market)).toBeNull()
})

it('keeps stocks without a figure at the end, whichever way it sorts', () => {
  const market = [
    stock('NONE', { rsi: null }),
    stock('LOW', { rsi: 20 }),
    stock('HIGH', { rsi: 80 }),
  ]
  expect(names(sortMeasured(market, 'rsi', false))).toEqual(['LOW', 'HIGH', 'NONE'])
  expect(names(sortMeasured(market, 'rsi', true))).toEqual(['HIGH', 'LOW', 'NONE'])
  expect(names(sortMeasured(market, 'name', false))).toEqual(['HIGH', 'LOW', 'NONE'])
})

it('knows which stocks joined and left', () => {
  expect(changesSince(['A', 'B'], ['B', 'C'])).toEqual({ joined: ['C'], left: ['A'] })
})

it('reads a screen that was saved while there were only stocks', () => {
  const filters: Filter[] = [{ kind: 'rsi', max: 40 }]
  const now: Screen = { type: 'stock', groups: ['Energy'], filters }
  expect(readScreen({ sectors: ['Energy'], filters })).toEqual(now)
  expect(readScreen(now)).toEqual(now)
})
