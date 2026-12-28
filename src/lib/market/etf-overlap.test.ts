import { describe, expect, it } from 'vitest'

import type { EtfProfile } from '@/lib/schemas/market-data'

import { overlapOf, pairsOf } from './etf-overlap'

type Holdings = Parameters<typeof overlapOf>[0]

const fund = (index: string, weights: Record<string, number>): Holdings => ({
  tracks: { name: index, symbol: null },
  companies: {
    companyCount: 50,
    weightsFrom: '2026-12-24',
    companies: Object.entries(weights).map(([company, weight]) => ({ symbol: company, weight })),
  },
  gold: null,
})
const gold: Holdings = {
  tracks: { name: 'Price of gold', symbol: null },
  companies: null,
  gold: { gramsPerUnit: 0.01 } satisfies EtfProfile['gold'],
}
const bonds: Holdings = { tracks: { name: 'Bonds', symbol: null }, companies: null, gold: null }

describe('overlapOf', () => {
  const large = fund('Large', { A: 0.5, B: 0.25, C: 0.125 })
  const tech = fund('Tech', { B: 0.5, A: 0.125, D: 0.25 })

  it('adds up the smaller weight of each shared company', () => {
    expect(overlapOf(large, tech)).toEqual({
      kind: 'companies',
      atLeast: 0.375,
      // Both have 12.5% in companies that aren't covered, which could be the same
      atMost: 0.5,
      shared: [
        { symbol: 'B', weights: [0.25, 0.5] },
        { symbol: 'A', weights: [0.5, 0.125] },
      ],
      only: [[{ symbol: 'C', weight: 0.125 }], [{ symbol: 'D', weight: 0.25 }]],
    })
  })

  it('is the same the other way round', () => {
    expect(overlapOf(tech, large)).toMatchObject({ atLeast: 0.375, atMost: 0.5 })
  })

  it('is exact when one of them is covered in full', () => {
    const covered = fund('Covered', { A: 0.5, D: 0.5 })
    expect(overlapOf(large, covered)).toMatchObject({ atLeast: 0.5, atMost: 0.5 })
  })

  it('never goes over 100% when rounded weights add up to more', () => {
    const rounded = { A: 0.6, B: 0.4001 }
    expect(overlapOf(fund('X', rounded), fund('Y', rounded))).toMatchObject({
      atLeast: 1,
      atMost: 1,
    })
  })

  it('knows funds of the same index, also of one without a page', () => {
    expect(overlapOf(large, fund('Large', { A: 0.4 }))).toEqual({ kind: 'sameIndex' })
    expect(overlapOf(bonds, bonds)).toEqual({ kind: 'sameIndex' })
  })

  it('knows gold, and says when it knows nothing', () => {
    expect(overlapOf(gold, { ...gold, tracks: bonds.tracks })).toEqual({ kind: 'bothGold' })
    expect(overlapOf(gold, large)).toEqual({ kind: 'nothing' })
    expect(overlapOf(large, bonds)).toEqual({ kind: 'unknown' })
    expect(overlapOf(gold, { ...large, gold: gold.gold })).toEqual({ kind: 'unknown' })
  })
})

it('pairs up all funds once', () => {
  expect(pairsOf(['A', 'B', 'C'])).toEqual([
    ['A', 'B'],
    ['A', 'C'],
    ['B', 'C'],
  ])
  expect(pairsOf(['A'])).toEqual([])
})
