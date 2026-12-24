import { describe, expect, it } from 'vitest'

import type { Candle } from '@/lib/schemas/market-data'

import { buyAnyTime, simulateTrades, type TradeRules } from './trades'

/** Candles from `[open, high, low, close]`, one per time step. */
const bars = (...prices: [number, number, number, number][]) =>
  prices.map(([open, high, low, close], time): Candle => ({
    time,
    open,
    high,
    low,
    close,
    volume: 1,
  }))
const rules: TradeRules = {
  cost: 0,
  maxCandles: 10,
  canBuy: () => true,
  mustSell: () => false,
}
const zone = { top: 100, bottom: 98, stop: 90, target: 120 }

/** Trades with the zone known after the first candle only. */
const tradeOnce = (candles: Candle[], change: Partial<TradeRules> = {}) =>
  simulateTrades(candles, [zone], { ...rules, ...change })

const first: [number, number, number, number] = [105, 106, 104, 105]

describe('buying', () => {
  const end: [number, number, number, number] = [130, 130, 130, 130]
  it.each([
    ['at the top of the zone when the price falls into it', [104, 105, 99, 101], 100],
    ['at the open when that is already inside the zone', [99, 101, 98, 100], 99],
    ['not at all when the price stays above the zone', [104, 106, 101, 103], undefined],
    ['not at all when the price opens below the zone', [97, 101, 96, 100], undefined],
  ] as const)('happens %s', (_, second, buyPrice) => {
    expect(tradeOnce(bars(first, [...second], end)).trades[0]?.buyPrice).toBe(buyPrice)
  })

  it('never happens in the candle that the zone comes from', () => {
    const { trades, openTrade } = tradeOnce(bars([104, 105, 99, 101]))
    expect(trades).toEqual([])
    expect(openTrade).toBeNull()
  })

  it('waits until the trade before is over', () => {
    const flat: [number, number, number, number] = [100, 101, 99, 100]
    const candles = bars(first, flat, flat, flat, flat, flat)
    const { trades } = simulateTrades(
      candles,
      candles.map(() => zone),
      { ...rules, maxCandles: 2 },
    )
    expect(trades.map(({ boughtAt, soldAt }) => [boughtAt, soldAt])).toEqual([
      [1, 2],
      [3, 4],
    ])
  })
})

describe('selling', () => {
  const buy: [number, number, number, number] = [104, 105, 99, 101]
  it.each([
    ['at the stop', [95, 96, 89, 92], 90, 'stop'],
    ['at the target', [115, 121, 114, 118], 120, 'target'],
    ['at the stop when both are in one candle', [105, 121, 89, 100], 90, 'stop'],
    ['at a worse price when it opens below the stop', [85, 95, 84, 94], 85, 'stop'],
    ['at a better price when it opens above the target', [125, 126, 80, 90], 125, 'target'],
  ] as const)('happens %s', (_, third, sellPrice, reason) => {
    const { trades } = tradeOnce(bars(first, buy, [...third]))
    expect(trades).toMatchObject([{ sellPrice, reason }])
  })

  it('counts the stop but not the target in the candle it was bought in', () => {
    expect(tradeOnce(bars(first, [104, 105, 88, 101])).trades).toMatchObject([{ sellPrice: 90 }])
    expect(tradeOnce(bars(first, [104, 125, 99, 101])).trades).toEqual([])
  })

  it('happens at the close when time is up', () => {
    const candles = bars(first, buy, [101, 103, 100, 102], [102, 104, 101, 103])
    expect(tradeOnce(candles, { maxCandles: 2 }).trades).toMatchObject([
      { soldAt: 2, sellPrice: 102, reason: 'time' },
    ])
    expect(tradeOnce(candles, { mustSell: (i) => i === 3 }).trades).toMatchObject([
      { soldAt: 3, sellPrice: 103, reason: 'time' },
    ])
  })

  it('takes the costs off the result', () => {
    const { trades } = tradeOnce(bars(first, buy, [115, 121, 114, 118]), { cost: 0.01 })
    expect(trades[0]!.result).toBeCloseTo(0.19)
  })

  it('leaves a trade open that has not ended', () => {
    const { trades, openTrade } = tradeOnce(bars(first, buy, [101, 103, 100, 102]))
    expect(trades).toEqual([])
    expect(openTrade).toEqual({ boughtAt: 1, buyPrice: 100, stop: 90, target: 120 })
  })
})

it('buys at every open when buying at any time', () => {
  const candles = bars([10, 10, 10, 10], [10, 11, 10, 11], [11, 13, 11, 12], [12, 12, 8, 9])
  const exits = candles.map(() => ({ below: 1, above: 2 }))
  const results = buyAnyTime(candles, exits, rules)
  // From 10 to the target at 12, from 11 to the stop at 10, and from 12 to the stop at 11
  expect(results).toEqual([12 / 10 - 1, 10 / 11 - 1, 11 / 12 - 1])
})
