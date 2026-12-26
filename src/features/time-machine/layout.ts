import { indicators } from '@/lib/indicators/catalogue'
import type { IndicatorId } from '@/lib/schemas/chart'

// Shared by the round and its skeleton, so both take up the same space

/** In pixels, with the time axis */
const PRICE_HEIGHT = 360
const INDICATOR_HEIGHT = 90

/** Heights of the price and of each indicator that has its own pane. */
export const paneHeights = (chosen: IndicatorId[]) => [
  PRICE_HEIGHT,
  ...chosen.filter((id) => indicators[id].hasPane).map(() => INDICATOR_HEIGHT),
]

/** Height of the whole chart in pixels. */
export const chartHeight = (chosen: IndicatorId[]) =>
  paneHeights(chosen).reduce((sum, pane) => sum + pane, 0)

export const roundLayout =
  'grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-stretch'

/** Room for the call and for the result, so the page doesn't jump at the reveal */
export const sideHeight = 'min-h-[25rem]'

export const cluesLayout = 'grid grid-cols-2 gap-2 lg:grid-cols-4'
