export interface ChartView {
  /** Pixels for each bar */
  spacing: number
  /** Bars from the latest one to the right edge. Negative when the latest one is out of sight. */
  offset: number
}

/**
 * Zooms in for a factor above 1, and out below. The latest bar stays where it is while it is in
 * sight. Otherwise the middle of the chart does.
 */
export function zoomView(
  { spacing, offset }: ChartView,
  factor: number,
  /** Of the chart, in pixels */
  width: number,
  limits: { min: number; max: number },
): ChartView {
  // The wheel can go further than these limits, and then a button must not zoom the other way
  const min = Math.min(limits.min, spacing)
  const max = Math.max(limits.max, spacing)
  const next = Math.min(max, Math.max(min, spacing * factor))
  const fromRight = offset >= 0 ? offset * spacing : width / 2
  return { spacing: next, offset: offset - fromRight / spacing + fromRight / next }
}
