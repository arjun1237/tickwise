import type { Series } from '@/lib/indicators/smoothing'

/** Width of every drawing, in its own units. Text of 13 units stays readable on a phone. */
export const WIDTH = 340

export interface Scale {
  x: (index: number) => number
  y: (value: number) => number
  /** Room for one candle or bar */
  step: number
}

/** Fits `count` steps and all of `values` into an area of a drawing. */
export function scaleTo(
  count: number,
  values: (number | null)[],
  {
    left = 8,
    right = WIDTH - 8,
    top = 10,
    bottom,
  }: Partial<Record<'left' | 'right' | 'top', number>> & {
    bottom: number
  },
): Scale {
  const known = values.filter((value) => value !== null)
  const low = Math.min(...known)
  const high = Math.max(...known)
  const step = (right - left) / count
  return {
    x: (index) => left + (index + 0.5) * step,
    y: (value) => bottom - ((value - low) / (high - low)) * (bottom - top),
    step,
  }
}

/** The path of a line, with a gap wherever a value is missing. */
export function pathOf(values: Series, { x, y }: Pick<Scale, 'x' | 'y'>) {
  let isDrawing = false
  return values
    .map((value, i) => {
      if (value === null) {
        isDrawing = false
        return ''
      }
      const command = isDrawing ? 'L' : 'M'
      isDrawing = true
      return `${command}${x(i).toFixed(1)} ${y(value).toFixed(1)}`
    })
    .join('')
}
