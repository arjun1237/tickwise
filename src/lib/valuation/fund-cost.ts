/** Years after which the cost is shown. */
export const costYears = [1, 5, 10, 20, 30] as const

/** Only to compare with. */
export const COMPARED_FEE = 0.01

/** Limits of the growth that the user assumes, as a ratio a year. */
export const growthLimits = { min: 0, max: 0.15, step: 0.005 }
/** Only a start for the slider, and no forecast. */
export const START_GROWTH = 0.08

/**
 * What a yearly fee takes from an amount that is left alone and grows. It counts the fee itself
 * and the growth that the money would have had, so it is the difference at the end.
 */
export function costOfFee(amount: number, fee: number, growth: number, years: number) {
  const withoutFee = amount * (1 + growth) ** years
  const withFee = withoutFee * (1 - fee) ** years
  return { withoutFee, withFee, cost: withoutFee - withFee }
}
