import { useLiveCandles } from '@/data/queries/candles'
import type { Horizon } from '@/lib/schemas/chart'

import { PriceChart, type PriceChartProps } from './price-chart'
import { useZone } from './use-zone'

/** The chart of an ETF, with its buy zone. The events on a stock's chart are about companies. */
export default function EtfChart({
  horizon,
  ...props
}: PriceChartProps & {
  /** Whose buy zone to show */
  horizon: Horizon
}) {
  const { timeframe } = props.setup
  const candles = useLiveCandles(props.symbol, timeframe)
  const { addZone, note } = useZone(props.symbol, horizon, timeframe)
  return <PriceChart {...props} candles={candles} decorate={addZone} note={note} />
}
