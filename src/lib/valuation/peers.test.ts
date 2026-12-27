import { describe, expect, it } from 'vitest'

import type { KeyRatios } from '@/lib/schemas/fundamentals'
import type { Sector } from '@/lib/schemas/market-data'

import {
  compareRatios,
  countBetter,
  findStronger,
  findStrongest,
  rankInSector,
  valueAgainstSector,
  type Company,
} from './peers'

const usual: KeyRatios = {
  priceToEarnings: 20,
  returnOnEquity: 0.2,
  debtToEquity: 0.5,
  earningsGrowth: 0.1,
  dividendYield: 0.02,
}
const company = (
  name: string,
  ratios: Partial<KeyRatios> = {},
  { sector = 'Energy', value = 100 }: { sector?: Sector; value?: number } = {},
): Company => ({
  symbol: `NSE:${name}`,
  ratios: { ...usual, ...ratios },
  stock: { type: 'stock', symbol: `NSE:${name}`, name, market: 'IN', sector, sharesOutstanding: 1 },
  value,
  yearChange: 0,
  profitRises: { risen: 5, years: 10 },
})
/** Better on two ratios and equal on the others. */
const strong: Partial<KeyRatios> = { priceToEarnings: 10, returnOnEquity: 0.3 }
const mine = company('MINE')
const names = (others: Company[], limit = 2) =>
  findStronger(mine, [mine, ...others], limit).stronger.map(({ company: { stock } }) => stock.name)

describe('compareRatios', () => {
  it('knows for each ratio whether higher or lower is better', () => {
    const all = compareRatios(
      { ...usual, priceToEarnings: 10, returnOnEquity: 0.1, debtToEquity: 0.1, earningsGrowth: 0 },
      usual,
    )
    expect(all.map(({ result }) => result)).toEqual(['better', 'worse', 'better', 'worse'])
    expect(countBetter(all)).toBe(2)
  })

  it('ignores small differences, also near zero', () => {
    const almost = { priceToEarnings: 18.1, returnOnEquity: 0.219, debtToEquity: 0.46 }
    const close = compareRatios({ ...usual, ...almost, earningsGrowth: 0.109 }, usual)
    expect(close.every(({ result }) => result === 'similar')).toBe(true)
    const low = { debtToEquity: 0.02, earningsGrowth: 0.001 }
    const nearZero = compareRatios(
      { ...usual, debtToEquity: 0.05, earningsGrowth: -0.005 },
      { ...usual, ...low },
    )
    expect(nearZero.every(({ result }) => result === 'similar')).toBe(true)
  })

  it('leaves out what one of them lacks, and the dividend', () => {
    const all = compareRatios({ ...usual, dividendYield: 0.09 }, { ...usual, debtToEquity: null })
    expect(all.map(({ ratio }) => ratio)).toEqual([
      'priceToEarnings',
      'returnOnEquity',
      'earningsGrowth',
    ])
    expect(all.every(({ result }) => result === 'similar')).toBe(true)
  })
})

describe('findStronger', () => {
  it('needs a clear lead', () => {
    const close = company('CLOSE', { priceToEarnings: 10 })
    const mixed = company('MIXED', { ...strong, debtToEquity: 2 })
    expect(names([mine, close, mixed])).toEqual([])
    expect(names([company('STRONG', strong)])).toEqual(['STRONG'])
  })

  it('never names a company that makes a loss', () => {
    const loss = company('LOSS', { priceToEarnings: null, debtToEquity: 0, earningsGrowth: 0.5 })
    expect(names([loss])).toEqual([])
  })

  it('puts the same sector before a similar size, then the clearest lead', () => {
    const other = { sector: 'Technology' } as const
    const best = company('BEST', { ...strong, debtToEquity: 0, earningsGrowth: 0.5 }, other)
    const sector = company('SECTOR', strong, { value: 5000 })
    const clearer = company('CLEARER', { ...strong, debtToEquity: 0 }, { value: 5000 })
    expect(names([best, sector, clearer], 3)).toEqual(['CLEARER', 'SECTOR', 'BEST'])
    expect(names([best, sector, clearer])).toHaveLength(2)
  })

  it('looks outside the sector only at companies of a similar size', () => {
    const sized = (name: string, value: number) =>
      company(name, strong, { sector: 'Technology', value })
    const others = [sized('HUGE', 201), sized('BIG', 200), sized('SMALL', 60), sized('TINY', 49)]
    expect(names(others)).toEqual(['SMALL', 'BIG'])
    expect(findStronger(mine, others, 2).checked).toBe(2)
  })
})

describe('rankInSector', () => {
  it('gives the best value the first place, and equal ones the same', () => {
    const sector = [
      mine,
      company('SAME'),
      company('BETTER', { ...strong, debtToEquity: 0.9 }),
      company('OTHER', strong, { sector: 'Technology' }),
    ]
    expect(rankInSector(mine, sector)).toEqual([
      { ratio: 'priceToEarnings', rank: 2, of: 3 },
      { ratio: 'returnOnEquity', rank: 2, of: 3 },
      { ratio: 'debtToEquity', rank: 1, of: 3 },
      { ratio: 'earningsGrowth', rank: 1, of: 3 },
    ])
  })

  it('leaves out what it lacks or too few others have', () => {
    const loss = company('LOSS', { priceToEarnings: null })
    expect(rankInSector(mine, [mine, loss])).toEqual([])
    const ranks = rankInSector(loss, [
      mine,
      loss,
      company('A'),
      company('B', { debtToEquity: null }),
    ])
    expect(ranks.map(({ ratio, of }) => [ratio, of])).toEqual([
      ['returnOnEquity', 4],
      ['debtToEquity', 3],
      ['earningsGrowth', 4],
    ])
  })
})

describe('findStrongest', () => {
  it('knows which way is better', () => {
    expect(findStrongest('priceToEarnings', [30, 15, null])).toEqual([false, true, false])
    expect(findStrongest('returnOnEquity', [0.3, 0.15])).toEqual([true, false])
  })

  it('shares the place when it is too close to call', () => {
    expect(findStrongest('priceToEarnings', [15, 15.9, 30])).toEqual([true, true, false])
  })

  it('names none when all are alike or there is nothing to compare', () => {
    expect(findStrongest('debtToEquity', [0.5, 0.52])).toEqual([false, false])
    expect(findStrongest('debtToEquity', [0.5, null])).toEqual([false, false])
    expect(findStrongest('debtToEquity', [null, null])).toEqual([false, false])
  })
})

describe('valueAgainstSector', () => {
  const cheap = company('CHEAP', { priceToEarnings: 15, returnOnEquity: 0.1 })

  it('compares the price and the returns with the middle of the sector', () => {
    const others = [cheap, mine, company('A'), company('B', {}, { sector: 'Technology' })]
    expect(valueAgainstSector(cheap, others)).toEqual({
      priceToEarnings: 15,
      sectorPriceToEarnings: 20,
      premium: -0.25,
      price: 'below',
      returns: 'below',
    })
    expect(valueAgainstSector(mine, others)).toMatchObject({ premium: 0, price: 'near' })
  })

  it('keeps the markets apart', () => {
    const american = company('US')
    american.stock.market = 'US'
    expect(valueAgainstSector(mine, [mine, cheap, american])).toBe('few-peers')
  })

  it('says why there is no answer', () => {
    const loss = company('LOSS', { priceToEarnings: null })
    expect(valueAgainstSector(loss, [loss, mine, cheap])).toBe('loss')
    expect(valueAgainstSector(mine, [mine])).toBe('few-peers')
  })
})
