import { useCallback } from 'react'

import { useAlertsIfAny } from '@/data/storage/alerts'
import { useChartColors } from '@/ui-lib/charts/colors'
import type { ChartSeries } from '@/ui-lib/charts/time-chart'

/** Draws a line on a price for each alert that waits for a price or level. */
export function useAlertLevels(symbol: string) {
  const alerts = useAlertsIfAny()
  const colors = useChartColors()
  return useCallback(
    (price: ChartSeries): ChartSeries => ({
      ...price,
      levels: [
        ...(price.levels ?? []),
        ...alerts.flatMap((alert) =>
          alert.symbol === symbol && alert.kind === 'price' && !alert.reached
            ? [{ value: alert.level, colour: colors.text, title: 'Alert', showOnAxis: true }]
            : [],
        ),
      ],
    }),
    [alerts, colors, symbol],
  )
}
