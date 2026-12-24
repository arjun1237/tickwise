import { expect, it } from 'vitest'

import { exampleCandles, joinCandles } from './example'

it('makes candles whose high and low contain the open and close', () => {
  for (const { open, high, low, close } of exampleCandles(150)) {
    expect(high).toBeGreaterThan(Math.max(open, close))
    expect(low).toBeLessThan(Math.min(open, close))
  }
})

it('joins candles into longer ones', () => {
  const candles = exampleCandles(10)
  const [first, second] = joinCandles(candles, 5)
  expect(first).toMatchObject({ open: candles[0]!.open, close: candles[4]!.close })
  expect(second).toMatchObject({ open: candles[5]!.open, close: candles[9]!.close })
  expect(first!.high).toBe(Math.max(...candles.slice(0, 5).map(({ high }) => high)))
})
