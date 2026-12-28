import { useCallback } from 'react'

import { useLiveCandles } from '@/data/queries/candles'
import type { Horizon } from '@/lib/schemas/chart'
import type { ChartSeries } from '@/ui-lib/charts/time-chart'

import { PriceChart, type PriceChartProps } from './price-chart'
import { useAlertLevels } from './use-alert-levels'
import { useZone } from './use-zone'

/** The chart of an ETF, a REIT or an InvIT, with its buy zone and alerts. The events on a stock's chart are about companies. */
export default function FundChart({
  horizon,
  ...props
}: PriceChartProps & {
  /** Whose buy zone to show */
  horizon: Horizon
}) {
  const { timeframe } = props.setup
  const candles = useLiveCandles(props.symbol, timeframe)
  const { addZone, note } = useZone(props.symbol, horizon, timeframe)
  const addAlerts = useAlertLevels(props.symbol)
  const decorate = useCallback(
    (price: ChartSeries) => addZone(addAlerts(price)),
    [addAlerts, addZone],
  )
  return <PriceChart {...props} candles={candles} decorate={decorate} note={note} />
}
