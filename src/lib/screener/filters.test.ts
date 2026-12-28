import { describe, expect, it } from 'vitest'

import type { Sector } from '@/lib/schemas/market-data'

import {
  changesSince,
  filterKinds,
  matches,
  runScreen,
  sortStocks,
  spreadOf,
  tightest,
  type Filter,
  type Measured,
  type Values,
} from './filters'

const nothing = Object.fromEntries(filterKinds.map((kind) => [kind, null])) as Values
const stock = (name: string, values: Partial<Values>, sector: Sector = 'Energy'): Measured => ({
  stock: { type: 'stock', symbol: `NSE:${name}`, name, market: 'IN', sector, sharesOutstanding: 1 },
  price: 100,
  values: { ...nothing, ...values },
})
const names = (list: Measured[]) => list.map((measured) => measured.stock.name)
const screen = (...filters: Filter[]) => ({ sectors: [], filters })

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
    expect(matches({ sectors: ['Technology', 'Energy'], filters: [] }, inEnergy)).toBe(true)
    expect(matches({ sectors: ['Technology'], filters: [] }, inEnergy)).toBe(false)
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
  const result = runScreen({ sectors: [], filters }, market)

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
    expect(result.nearMisses.map(({ measured, filter }) => [measured.stock.name, filter.kind]))
      .toEqual([['CLOSE', 'priceToEarnings']]) // prettier-ignore
    expect(runScreen({ sectors: [], filters: filters.slice(0, 1) }, market).nearMisses).toEqual([])
  })

  it('counts what the sectors leave out', () => {
    const inTechnology = runScreen({ sectors: ['Technology'], filters }, market)
    expect([inTechnology.matches.length, inTechnology.withoutSectors]).toEqual([0, 1])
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
  expect(names(sortStocks(market, 'rsi', false))).toEqual(['LOW', 'HIGH', 'NONE'])
  expect(names(sortStocks(market, 'rsi', true))).toEqual(['HIGH', 'LOW', 'NONE'])
  expect(names(sortStocks(market, 'name', false))).toEqual(['HIGH', 'LOW', 'NONE'])
})

it('knows which stocks joined and left', () => {
  expect(changesSince(['A', 'B'], ['B', 'C'])).toEqual({ joined: ['C'], left: ['A'] })
})
