import { indicators } from '@/lib/indicators/catalogue'
import type { ChartSetup } from '@/lib/schemas/chart'

const PRICE_HEIGHT = 340
const VOLUME_HEIGHT = 70
const INDICATOR_HEIGHT = 100
const TIME_AXIS_HEIGHT = 28

/** Heights of the price, the volume and each indicator that has its own pane. */
export const paneHeights = ({ indicators: chosen }: ChartSetup) => [
  PRICE_HEIGHT,
  VOLUME_HEIGHT,
  ...chosen.filter((id) => indicators[id].hasPane).map(() => INDICATOR_HEIGHT),
]

/** Height of the whole chart in pixels. */
export const chartHeight = (setup: ChartSetup) =>
  paneHeights(setup).reduce((sum, pane) => sum + pane, TIME_AXIS_HEIGHT)
