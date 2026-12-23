import { expect, it } from 'vitest'

import { heatColour, mixHex } from './color'

it('mixes two colours', () => {
  expect(mixHex('#000000', '#ffffff', 0)).toBe('#000000')
  expect(mixHex('#000000', '#ff8000', 0.5)).toBe('#804000')
  expect(mixHex('#000000', '#ffffff', 1)).toBe('#ffffff')
})

it('colours moves by direction and size', () => {
  const colours = { up: '#00ff00', down: '#ff0000', flat: '#000000' }
  expect(heatColour(0, colours)).toBe('#000000')
  expect(heatColour(0.015, colours)).toBe('#003300')
  expect(heatColour(-0.03, colours)).toBe('#660000')
  // No stronger past the limit
  expect(heatColour(0.2, colours)).toBe(heatColour(0.03, colours))
})
