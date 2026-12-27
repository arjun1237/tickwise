import { describe, expect, it } from 'vitest'

import { fight, standing, type Battle } from './battle'
import type { Company } from './peers'

type Changes = Partial<Company['ratios'] & Pick<Company, 'yearChange' | 'profitRises'>>

function company(name: string, changes: Changes = {}): Company {
  const { yearChange = 0.1, profitRises = { risen: 5, years: 10 }, ...ratios } = changes
  const symbol = `NSE:${name}`
  return {
    symbol,
    ratios: {
      priceToEarnings: 20,
      returnOnEquity: 0.2,
      debtToEquity: 0.5,
      earningsGrowth: 0.1,
      dividendYield: 0.02,
      ...ratios,
    },
    stock: { type: 'stock', symbol, name, market: 'IN', sector: 'Energy', sharesOutstanding: 1 },
    value: 100,
    yearChange,
    profitRises,
  }
}
const results = ({ rounds }: Battle) => rounds.map(({ result }) => result)

describe('fight', () => {
  const usual = company('USUAL')

  it('knows for each factor whether higher or lower wins', () => {
    const other = company('OTHER', {
      priceToEarnings: 10,
      returnOnEquity: 0.1,
      debtToEquity: 0.1,
      earningsGrowth: 0.3,
      profitRises: { risen: 8, years: 10 },
      yearChange: -0.2,
    })
    const battle = fight([usual, other], [usual, other])
    expect(results(battle)).toEqual([1, 0, 1, 1, 1, 0])
    expect(battle.wins).toEqual([2, 4])
  })

  it('calls no winner when the figures are close', () => {
    const other = company('OTHER', {
      priceToEarnings: 21,
      profitRises: { risen: 6, years: 10 },
      yearChange: 0.14,
    })
    const battle = fight([usual, other], [usual, other])
    expect(battle).toMatchObject({ wins: [0, 0], close: 6 })
  })

  it('gives the same result the other way round, also at the limit for a small difference', () => {
    // 10% of the higher one covers the difference, 10% of the lower one doesn't
    const [low, high] = [
      company('LOW', { returnOnEquity: 0.3 }),
      company('HIGH', { returnOnEquity: 0.332 }),
    ]
    expect(results(fight([low, high], []))).toEqual(results(fight([high, low], [])))
  })

  it('leaves out a round when one company has no figure', () => {
    const bank = company('BANK', { debtToEquity: null })
    const { rounds, wins, close } = fight([usual, bank], [])
    expect(rounds[2]).toMatchObject({ result: 'unknown', isKnown: [true, false] })
    expect([wins, close]).toEqual([[0, 0], 5])
  })
})

describe('standing', () => {
  const market = [10, 20, 20, 30, null].map((priceToEarnings, i) =>
    company(`S${i}`, { priceToEarnings }),
  )
  const all = market.map((one) => standing('value', one, market))

  it('is the share of the others that a company beats, with half for equal ones', () => {
    expect(all).toEqual([1, 0.5, 0.5, 0, null])
  })

  it('says nothing among too few companies', () => {
    expect(standing('value', market[0]!, market.slice(0, 2))).toBeNull()
  })
})
