import { useCallback, useMemo, useState } from 'react'

import { useDailyHistories } from '@/data/queries/candles'
import { formatGrowth, formatRoundMoney } from '@/lib/format/numbers'
import { formatAxisTime, formatDate, type AxisUnit } from '@/lib/format/times'
import {
  comparePerformance,
  type Performance,
  type PerformanceRange,
} from '@/lib/market/performance'
import { parseSymbol } from '@/lib/market/symbols'
import { usePreferences } from '@/stores/preferences'
import { useChartColors, type ChartColors } from '@/ui-lib/charts/colors'
import { TimeChart, type ChartSeries } from '@/ui-lib/charts/time-chart'
import { useSize } from '@/ui-lib/common/use-size'

import { marketsOf, type ComparedStock } from './compared'
import { Growth, StockLink } from './compared-stock'
import {
  CHART_HEIGHT,
  currencyNote,
  HEADING,
  performanceLayout,
  ROW,
  summaryHeight,
} from './performance-layout'

/** Enough trading days for five years. Shorter ranges share their request with the stock page. */
const FIVE_YEARS = 1300
/** The example amount for beginners, in the currency of each stock */
const AMOUNT = 10_000
/** In pixels. Below this width the names would cover the lines. */
const ROOM_FOR_NAMES = 560
const NAME_WIDTH = 100

const formatAxis = (time: number, unit: AxisUnit) => formatAxisTime(time, unit, 'UTC')
// Percentages instead of ratios, so that the axis can pick round steps
const formatLevel = (percentage: number) => formatGrowth(percentage / 100)

const colourOf = (slot: number, colors: ChartColors) =>
  colors[`series${slot + 1}` as `series${1 | 2 | 3 | 4 | 5}`]

export default function PerformanceChart({
  compared,
  range,
}: {
  compared: ComparedStock[]
  range: PerformanceRange
}) {
  const symbols = compared.map(({ stock }) => stock.symbol)
  const histories = useDailyHistories(symbols, range === '5Y' ? FIVE_YEARS : undefined)
  const performance = useMemo(() => comparePerformance(histories, range), [histories, range])
  if (!performance) return <p className="text-sm">There are no prices to compare yet.</p>
  return <PerformanceContent compared={compared} performance={performance} range={range} />
}

function PerformanceContent({
  compared,
  performance,
  range,
}: {
  compared: ComparedStock[]
  performance: Performance
  range: PerformanceRange
}) {
  const level = usePreferences((state) => state.level)
  const colors = useChartColors()
  const [hovered, setHovered] = useState<number | null>(null)
  const { ref, width } = useSize<HTMLDivElement>()
  const hasNames = width >= ROOM_FOR_NAMES
  const { dates, stocks, isShortened } = performance

  const series = useMemo(
    () =>
      compared.map(({ stock, slot }, i): ChartSeries => ({
        id: stock.symbol,
        kind: 'line',
        pane: 0,
        title: hasNames ? parseSymbol(stock.symbol).ticker : '',
        showLast: true,
        format: formatLevel,
        colour: colourOf(slot, colors),
        data: dates.map((time, day) => ({ time, value: stocks[i]!.changes[day]! * 100 })),
        // Where all of them started
        levels: i === 0 ? [{ value: 0, colour: colors.text }] : [],
      })),
    [colors, compared, dates, hasNames, stocks],
  )

  const onHover = useCallback((time: number | null) => setHovered(time), [])
  const last = dates.length - 1
  const found = hovered === null ? -1 : dates.indexOf(hovered)
  const index = found === -1 ? last : found
  const start = formatDate(dates[0]!)
  const names = compared.map(({ stock }) => stock.name)

  return (
    <div className="grid grid-cols-1 gap-3">
      <div className={performanceLayout}>
        <div ref={ref} className="min-w-0">
          <TimeChart
            label={`Line chart of how ${names.join(', ')} changed from ${start} to ${formatDate(dates[last]!)}. The table lists the results.`}
            series={series}
            height={CHART_HEIGHT}
            paneHeights={[1]}
            viewKey={range}
            fitWithSpace={hasNames ? NAME_WIDTH : 4}
            formatAxisTime={formatAxis}
            formatTime={formatDate}
            onHover={onHover}
          />
        </div>
        <table className="w-full text-sm">
          <thead className="text-xs text-muted-foreground">
            <tr className="border-b" style={{ height: `${HEADING}rem` }}>
              <th className="text-left font-medium">
                <span className="sr-only">Stock</span>
                <span aria-hidden className="font-normal">
                  {found === -1 ? `Since ${start}` : `Up to ${formatDate(dates[index]!)}`}
                </span>
              </th>
              <th className="pl-2 text-right font-medium">Change</th>
              {level === 'beginner' && (
                <th className="pl-2 text-right font-medium">10,000 became</th>
              )}
              <th className="pl-2 text-right font-medium">Worst fall</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {compared.map((item, i) => {
              const { changes, worstFall } = stocks[i]!
              const change = changes[index]!
              return (
                <tr key={item.stock.symbol} style={{ height: `${ROW}rem` }}>
                  <th scope="row" className="text-left">
                    <StockLink compared={item} />
                  </th>
                  <td className="pl-2 text-right font-semibold">
                    <Growth ratio={change} />
                  </td>
                  {level === 'beginner' && (
                    <td className="pl-2 text-right font-mono">
                      {formatRoundMoney(AMOUNT * (1 + change), item.stock.market)}
                    </td>
                  )}
                  <td className="pl-2 text-right font-mono text-muted-foreground">
                    {formatGrowth(worstFall)}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {level === 'beginner' && compared.length > 1 && (
        <Summary compared={compared} performance={performance} start={start} />
      )}
      {(marketsOf(compared).length > 1 || isShortened) && (
        <p className={currencyNote}>
          {marketsOf(compared).length > 1 &&
            "Each stock is measured in its own currency. Changes in the exchange rate aren't included. "}
          {isShortened && `Starts on ${start}, as not every stock has older prices.`}
        </p>
      )}
    </div>
  )
}

/** The result in words: who gained most, and who was easiest to hold. */
function Summary({
  compared,
  performance: { stocks },
  start,
}: {
  compared: ComparedStock[]
  performance: Performance
  start: string
}) {
  const rows = compared.map(({ stock }, i) => ({
    name: stock.name,
    change: stocks[i]!.changes.at(-1)!,
    worstFall: stocks[i]!.worstFall,
  }))
  const best = rows.reduce((a, b) => (b.change > a.change ? b : a))
  const calmest = rows.reduce((a, b) => (b.worstFall > a.worstFall ? b : a))
  return (
    <div
      className={`flex items-center rounded-lg border bg-inset px-3 py-2.5 text-xs leading-relaxed text-secondary-foreground ${summaryHeight}`}
    >
      <p>
        <strong className="font-semibold text-primary">In plain words:</strong> since {start},{' '}
        {best.name} {best.change >= 0 ? 'gained the most' : 'lost the least'} (
        {formatGrowth(best.change)}). {calmest === best ? 'It also' : calmest.name} had the calmest
        ride: at worst it was {formatGrowth(calmest.worstFall).replace('−', '')} below an earlier
        high. A strong past doesn&apos;t mean a strong future.
      </p>
    </div>
  )
}
