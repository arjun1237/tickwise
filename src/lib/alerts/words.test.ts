import { expect, it } from 'vitest'

import { parseWish } from './words'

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
