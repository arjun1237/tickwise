import { z } from 'zod'

export type DrawingTool = 'line' | 'scribble'

/** Colours of the theme to draw with. They change with light and dark, to stay readable. */
export const inkNames = {
  pink: 'Pink',
  teal: 'Teal',
  orange: 'Orange',
  purple: 'Purple',
  gold: 'Gold',
  /** White in the dark theme */
  contrast: 'Black',
} as const

export type NamedInk = keyof typeof inkNames
/** A colour of the theme, or any other as `#rrggbb` */
export type Ink = NamedInk | `#${string}`

const isInk = (value: unknown): value is Ink =>
  typeof value === 'string' && (Object.hasOwn(inkNames, value) || /^#[\da-f]{6}$/i.test(value))

/** Reads a saved colour, which can be old or edited by hand. */
export const inkSchema = z.custom<Ink>(isInk).catch('pink')

/** A place on a chart. It stays the same when the chart scrolls, rescales or gets new candles. */
export interface Spot {
  /** Of the candle at or before it, or of the first or last one if it lies outside them */
  time: number
  /** In candles after that one. Before the first candle it is negative. */
  offset: number
  /** On the scale of the series it is drawn over */
  value: number
}

export interface Stroke {
  /** The series it is drawn over, as each pane has its own scale */
  on: string
  ink: Ink
  /** A straight line has two, a scribble has many */
  spots: Spot[]
}

/** Finds the candle for a position in candles from the first one. Needs at least one candle. */
export function toMoment(times: number[], position: number) {
  const index = Math.min(times.length - 1, Math.max(0, Math.floor(position)))
  return { time: times[index]!, offset: position - index }
}
