import { expect, it } from 'vitest'

import { exampleAmounts, parseRiskAmounts } from './risk'

it('keeps saved amounts, also an emptied field', () => {
  const saved = { IN: { invest: 10_000, limit: null }, US: { invest: 500, limit: 20 } }
  expect(parseRiskAmounts(saved)).toEqual(saved)
})

it('replaces what it cannot read', () => {
  expect(parseRiskAmounts(undefined)).toEqual(exampleAmounts)
  expect(parseRiskAmounts({ IN: { invest: -5, limit: 100 }, US: 'x' })).toEqual({
    IN: { invest: exampleAmounts.IN.invest, limit: 100 },
    US: exampleAmounts.US,
  })
})
