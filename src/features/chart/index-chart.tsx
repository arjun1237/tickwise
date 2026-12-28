import { useLiveCandles } from '@/data/queries/candles'
import { formatLevel } from '@/lib/format/numbers'

import { PriceChart, type PriceChartProps } from './price-chart'
import { useAlertLevels } from './use-alert-levels'

/** The chart of an index: levels instead of prices in money, alerts, and no volume. */
export default function IndexChart(props: PriceChartProps) {
  const candles = useLiveCandles(props.symbol, props.setup.timeframe)
  const decorate = useAlertLevels(props.symbol)
  return (
    <PriceChart
      {...props}
      candles={candles}
      format={formatLevel}
      hasVolume={false}
      decorate={decorate}
    />
  )
}
