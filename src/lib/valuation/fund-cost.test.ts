import { describe, expect, it } from 'vitest'

import { costOfFee } from './fund-cost'

describe('costOfFee', () => {
  it('is the fee on the amount after a year without growth', () => {
    expect(costOfFee(50_000, 0.01, 0, 1).cost).toBeCloseTo(500)
  })

  it('grows with the money', () => {
    const { withoutFee, withFee, cost } = costOfFee(1000, 0.01, 0.1, 2)
    expect(withoutFee).toBeCloseTo(1210)
    // 1000 × 1.1 × 0.99 × 1.1 × 0.99
    expect(withFee).toBeCloseTo(1185.921)
    expect(cost).toBeCloseTo(24.079)
  })

  it('costs nothing without a fee', () => {
    expect(costOfFee(1000, 0, 0.08, 30).cost).toBe(0)
  })
})
