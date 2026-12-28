import { describe, expect, it } from 'vitest'

import { emptyScreen, type Screen } from './filters'
import { forOtherMarket, fromSearch, isSameScreen, onlyType, toSearch } from './link'
import { describeScreen, parseLimit } from './words'

const screen: Screen = {
  type: 'stock',
  groups: ['Health Care', 'Technology'],
  filters: [
    { kind: 'marketCap', min: 5e12 },
    { kind: 'returnOnEquity', min: 0.15 },
    { kind: 'sectorPremium', min: -0.255, max: 0 },
    { kind: 'rsi' },
  ],
}

describe('the address of a screen', () => {
  it('is readable and gives the same screen back', () => {
    const search = toSearch(screen, 'IN')
    expect(search).toEqual({
      market: 'IN',
      sectors: 'Health Care,Technology',
      filters: 'marketCap:500000..,returnOnEquity:15..,sectorPremium:-25.5..0,rsi:..',
    })
    expect(fromSearch(search, 'IN')).toEqual(screen)
  })

  it('names the type for ETFs only, so that older links still mean stocks', () => {
    const funds: Screen = {
      type: 'etf',
      groups: ['manySectors', 'gold'],
      filters: [
        { kind: 'yearlyFee', max: 0.0005 },
        { kind: 'companyCount', min: 50 },
      ],
    }
    const search = toSearch(funds, 'US')
    expect(search).toEqual({
      market: 'US',
      type: 'etf',
      holds: 'manySectors,gold',
      filters: 'yearlyFee:..0.05,companyCount:50..',
    })
    expect(fromSearch(search, 'US')).toEqual(funds)
    expect(fromSearch({ filters: 'rsi:..40' }, 'US').type).toBe('stock')
  })

  it('has what trusts own in a part of its own', () => {
    const trusts: Screen = {
      type: 'trust',
      groups: ['offices', 'healthCare'],
      filters: [
        { kind: 'payoutYield', min: 0.055 },
        { kind: 'ownMoney', max: 0.25 },
      ],
    }
    const search = toSearch(trusts, 'IN')
    expect(search).toEqual({
      market: 'IN',
      type: 'trust',
      owns: 'offices,healthCare',
      filters: 'payoutYield:5.5..,ownMoney:..25',
    })
    expect(fromSearch(search, 'IN')).toEqual(trusts)
    expect(describeScreen(trusts, 'IN')).toBe(
      'Offices or Homes for older people and medical buildings, Payout yield at least 5.5%, Own money in payouts at most 25%',
    )
    expect(onlyType('trust')).toEqual({ type: 'trust' })
    expect(onlyType('stock')).toEqual({})
  })

  it('drops filters and groups of the other type', () => {
    const mixed = {
      sectors: 'Energy',
      holds: 'gold',
      owns: 'malls',
      filters: 'yearlyFee:..1,payoutYield:5..,rsi:..40,macd:0..,debtToEquity:..1',
    }
    const kinds = (type?: string) =>
      fromSearch({ ...mixed, type }, 'IN').filters.map(({ kind }) => kind)
    expect(kinds('etf')).toEqual(['yearlyFee', 'rsi', 'macd'])
    expect(kinds()).toEqual(['rsi', 'macd', 'debtToEquity'])
    expect(fromSearch({ ...mixed, type: 'etf' }, 'IN').groups).toEqual(['gold'])
    expect(kinds('trust')).toEqual(['payoutYield', 'rsi', 'macd'])
    expect(fromSearch({ ...mixed, type: 'trust' }, 'IN').groups).toEqual(['malls'])
    expect(fromSearch(mixed, 'IN').groups).toEqual(['Energy'])
  })

  it('keeps the market without filters', () => {
    expect(toSearch(emptyScreen('stock'), 'US')).toEqual({ market: 'US' })
  })

  it('leaves out what it does not understand', () => {
    const { groups, filters } = fromSearch(
      {
        type: 'magic',
        sectors: 'Magic,Energy',
        filters:
          'luck:7..,rsi:abc..,debtToEquity:-1..,priceToEarnings:..20,priceToEarnings:..30,nonsense',
      },
      'IN',
    )
    expect(groups).toEqual(['Energy'])
    expect(filters).toEqual([{ kind: 'priceToEarnings', max: 20 }])
    expect(fromSearch({ filters: 5 }, 'IN')).toEqual(emptyScreen('stock'))
  })
})

it('drops company sizes for the other market, as its currency differs', () => {
  expect(forOtherMarket(screen).filters.map(({ kind }) => kind)).not.toContain('marketCap')
})

it('compares screens without looking at the order', () => {
  const turned = {
    ...screen,
    groups: screen.groups.toReversed(),
    filters: screen.filters.toReversed(),
  }
  expect(isSameScreen(screen, turned, 'IN')).toBe(true)
  expect(isSameScreen(screen, { ...screen, groups: [] }, 'IN')).toBe(false)
  expect(isSameScreen(emptyScreen('stock'), emptyScreen('etf'), 'IN')).toBe(false)
})

describe('parseLimit', () => {
  it('reads what people type', () => {
    expect(parseLimit('returnOnEquity', ' 12.5 %', 'IN')).toBe(0.125)
    expect(parseLimit('month', '−5', 'IN')).toBe(-0.05)
    expect(parseLimit('marketCap', '1,50,000', 'IN')).toBe(1.5e12)
    expect(parseLimit('marketCap', '$200', 'US')).toBe(2e11)
    expect(parseLimit('rsi', '', 'IN')).toBeUndefined()
  })

  it('refuses what cannot be a limit', () => {
    for (const text of ['abc', '1.2.3', '-', '-5']) expect(parseLimit('rsi', text, 'IN')).toBeNull()
  })
})

it('describes a screen in words', () => {
  expect(describeScreen(screen, 'IN')).toBe(
    'Health Care or Technology, Market cap at least ₹5,00,000 Cr, ROE at least 15%, P/E against its sector from −25.5% to 0%, RSI any',
  )
  const below: Screen = { ...emptyScreen('stock'), filters: [{ kind: 'macd', max: 0 }] }
  expect(describeScreen(below, 'US')).toBe('MACD below its signal')
  const funds: Screen = {
    type: 'etf',
    groups: ['oneSector', 'gold'],
    filters: [
      { kind: 'yearlyFee', max: 0.002 },
      { kind: 'companyCount', min: 1000 },
    ],
  }
  expect(describeScreen(funds, 'US')).toBe(
    'One sector or Gold, Yearly fee at most 0.20%, Companies inside at least 1,000',
  )
})
