/** One value per candle, in the same order. `null` until there is enough history. */
export type Series = (number | null)[]

export const average = (values: number[]) =>
  values.reduce((sum, value) => sum + value, 0) / values.length

/** Runs `calculate` on the last `period` values at each position. */
export function rolling(
  values: number[],
  period: number,
  calculate: (window: number[]) => number,
): Series {
  // Each window is calculated afresh, as a running total would build up rounding errors
  return values.map((_, i) =>
    i < period - 1 ? null : calculate(values.slice(i - period + 1, i + 1)),
  )
}

/**
 * Moves part of the way (`weight`) towards each new value. Starts from the plain average of
 * the first `period` values.
 */
function smooth(values: number[], period: number, weight: number): Series {
  let last = 0
  return values.map((value, i) => {
    if (i < period - 1) return null
    last = i === period - 1 ? average(values.slice(0, period)) : last + (value - last) * weight
    return last
  })
}

export const exponential = (values: number[], period: number) =>
  smooth(values, period, 2 / (period + 1))

/** Wilder's slower smoothing, which RSI and ATR are defined with. */
export const wilder = (values: number[], period: number) => smooth(values, period, 1 / period)

/** Lines a series that starts `count` candles late up with the candles again. */
export const startAfter = (count: number, series: Series): Series => [
  ...Array<null>(count).fill(null),
  ...series,
]
