import { expect, it } from 'vitest'

import { createAlert } from './alerts'
import { describeAlert, parseWish } from './words'

it.each([
  ['price', '3,800', 3800],
  ['price', '₹1,23,456.50', 123456.5],
  ['price', '0', null],
  ['price', '-5', null],
  ['price', '', null],
  ['price', '1.234', null],
  ['price', 'lots', null],
  ['move', '3.5%', 0.035],
  ['move', '.5', 0.005],
  ['move', '2.25', null],
  ['move', '0', null],
  ['move', '101', null],
] as const)('reads a %s of "%s" as %s', (kind, text, value) => {
  expect(parseWish(kind, text)).toBe(value)
})

it('shows the level of an index without a currency', () => {
  const quote = { price: 100, previousClose: 100, open: 100, high: 100, low: 100, volume: 0 }
  const wordsFor = (symbol: string, type: 'etf' | 'index') =>
    describeAlert(
      createAlert(
        { kind: 'price', level: 90 },
        { ...quote, symbol, time: 0 },
        { market: 'IN', type },
        0,
      )!,
    )
  expect(wordsFor('NSE:NIFTY', 'index')).toBe('Falls to 90.00')
  expect(wordsFor('NSE:GOLDBEES', 'etf')).toBe('Falls to ₹90.00')
})
