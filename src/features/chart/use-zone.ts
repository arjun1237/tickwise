import { useCallback } from 'react'

import { useBuyZone } from '@/data/queries/outlook'
import { formatPrice } from '@/lib/format/numbers'
import { parseSymbol } from '@/lib/market/symbols'
import type { Horizon } from '@/lib/schemas/chart'
import type { Timeframe } from '@/lib/schemas/market-data'
import { signalRules } from '@/lib/signals/rules'
import type { Zone } from '@/lib/signals/trades'
import { useChartColors, type ChartColors } from '@/ui-lib/charts/colors'
import type { ChartSeries } from '@/ui-lib/charts/time-chart'

/** The buy zone as a band, with lines for its stop-loss and target. */
function withZone(price: ChartSeries, zone: Zone, colors: ChartColors, fit: boolean): ChartSeries {
  const { top, bottom, stop, target } = zone
  return {
    ...price,
    band: {
      from: bottom,
      to: top,
      colour: colors.accent,
      label: 'Buy zone',
      ...(fit && { fit: { low: stop, high: target } }),
    },
    levels: [
      ...(price.levels ?? []),
      { value: target, colour: colors.up, title: 'Target', showOnAxis: true },
      { value: stop, colour: colors.down, title: 'Stop-loss', showOnAxis: true },
    ],
  }
}

/** Draws the buy zone of a horizon on a price, and puts it in words. */
export function useZone(symbol: string, horizon: Horizon, timeframe: Timeframe) {
  const { market } = parseSymbol(symbol)
  const zone = useBuyZone(symbol, horizon)
  const colors = useChartColors()
  const addZone = useCallback(
    (price: ChartSeries): ChartSeries => {
      // On other timeframes the levels can be so far apart that the candles would look flat
      const fit = timeframe === signalRules[horizon].timeframe
      return zone ? withZone(price, zone, colors, fit) : price
    },
    [colors, horizon, timeframe, zone],
  )
  const note = zone
    ? ` It marks the buy zone from ${formatPrice(zone.bottom, market)} to ${formatPrice(zone.top, market)}.`
    : ''
  return { addZone, note }
}
