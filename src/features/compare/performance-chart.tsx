import { useCallback, useMemo, useState } from 'react'

import { useDailyHistories } from '@/data/queries/candles'
import { useDividends } from '@/data/queries/dividends'
import { useTrustProfiles } from '@/data/queries/trust'
import { formatGrowth, formatPoints, formatRoundMoney } from '@/lib/format/numbers'
import { formatAxisTime, formatDate, type AxisUnit } from '@/lib/format/times'
import { typeWords } from '@/lib/market/instruments'
import {
  comparePerformance,
  type Performance,
  type PerformanceRange,
} from '@/lib/market/performance'
import { parseSymbol } from '@/lib/market/symbols'
import type { TrustProfile } from '@/lib/schemas/market-data'
import { lateStart } from '@/lib/valuation/payouts'
import { usePreferences } from '@/stores/preferences'
import { useChartColors, type ChartColors } from '@/ui-lib/charts/colors'
import { TimeChart, type ChartSeries } from '@/ui-lib/charts/time-chart'
import { useSize } from '@/ui-lib/common/use-size'

import { areEtfs, areTrusts, fullName, kindOf, type Compared } from './compared'
import { Growth, InstrumentLink } from './compared-link'
import { CHART_HEIGHT, HEADING, performanceLayout, ROW, summaryHeight } from './performance-layout'

/** Enough trading days for five years. Shorter ranges share their request with the stock page. */
const FIVE_YEARS = 1300
/** The example amount for beginners, in the currency of the market */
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
  withDividends,
}: {
  compared: Compared[]
  range: PerformanceRange
  withDividends: boolean
}) {
  const symbols = compared.map(({ instrument }) => instrument.symbol)
  const histories = useDailyHistories(symbols, range === '5Y' ? FIVE_YEARS : undefined)
  const isTrusts = areTrusts(compared)
  const dividends = useDividends(withDividends && !isTrusts ? symbols : [])
  const profiles = useTrustProfiles(withDividends && isTrusts ? symbols : [])
  const prices = useMemo(() => comparePerformance(histories, range), [histories, range])
  const performance = useMemo(
    () =>
      withDividends
        ? comparePerformance(
            histories,
            range,
            isTrusts ? profiles.map(({ payouts }) => payouts) : dividends,
          )
        : prices,
    [dividends, histories, isTrusts, prices, profiles, range, withDividends],
  )
  if (!performance || !prices) return <p className="text-sm">There are no prices to compare yet.</p>
  return (
    <PerformanceContent
      compared={compared}
      performance={performance}
      prices={withDividends ? prices : null}
      range={range}
      profiles={profiles}
    />
  )
}

function PerformanceContent({
  compared,
  performance,
  prices,
  range,
  profiles,
}: {
  compared: Compared[]
  performance: Performance
  /** The same without dividends, if they are included */
  prices: Performance | null
  range: PerformanceRange
  /** Of trusts, if their payouts are included */
  profiles: TrustProfile[]
}) {
  const level = usePreferences((state) => state.level)
  const colors = useChartColors()
  const [hovered, setHovered] = useState<number | null>(null)
  const { ref, width } = useSize<HTMLDivElement>()
  const hasNames = width >= ROOM_FOR_NAMES
  const { dates, stocks, isShortened } = performance
  const isEtfs = areEtfs(compared)
  const isTrusts = areTrusts(compared)
  const { one, noun } = typeWords[compared[0]!.instrument.type]

  const series = useMemo(
    () =>
      compared.map(({ instrument, slot }, i): ChartSeries => ({
        id: instrument.symbol,
        kind: 'line',
        pane: 0,
        title: hasNames ? parseSymbol(instrument.symbol).ticker : '',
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
  const late = profiles.flatMap(({ payouts, payoutsPerYear }, i) => {
    const missing = lateStart(payouts, payoutsPerYear, dates[0]!)
    return missing ? [{ name: fullName(compared[i]!.instrument), ...missing }] : []
  })
  const names = compared.map(({ instrument }) => fullName(instrument))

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
                <span className="sr-only">{one}</span>
                <span aria-hidden className="font-normal">
                  {found === -1 ? `Since ${start}` : `Up to ${formatDate(dates[index]!)}`}
                </span>
              </th>
              <th className="pl-2 text-right font-medium">
                {!prices && (isTrusts ? 'Price only' : 'Change')}
                {prices && (isTrusts ? 'With payouts' : 'With dividends')}
                {prices && isTrusts && (
                  <span className="block font-normal whitespace-nowrap">and price only</span>
                )}
              </th>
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
                <tr key={item.instrument.symbol} style={{ height: `${ROW}rem` }}>
                  <th scope="row" className="text-left">
                    <InstrumentLink compared={item} />
                    {isTrusts && (
                      <span className="block text-2xs font-normal text-muted-foreground">
                        {kindOf(item.instrument)}
                      </span>
                    )}
                  </th>
                  <td className="pl-2 text-right font-semibold">
                    <Growth ratio={change} />
                    {prices && (
                      <span className="block font-mono text-xs font-normal whitespace-nowrap text-muted-foreground">
                        {isTrusts ? (
                          <>
                            <span className="sr-only">by price only </span>
                            {formatGrowth(prices.stocks[i]!.changes[index]!)}
                          </>
                        ) : (
                          <>
                            <span className="sr-only">of which dividends </span>
                            {formatPoints(change - prices.stocks[i]!.changes[index]!)}
                          </>
                        )}
                      </span>
                    )}
                  </td>
                  {level === 'beginner' && (
                    <td className="pl-2 text-right font-mono">
                      {formatRoundMoney(AMOUNT * (1 + change), item.instrument.market)}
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
        <Summary compared={compared} performance={performance} prices={prices} start={start} />
      )}
      {prices && (
        <p className="text-xs text-muted-foreground">
          {isTrusts
            ? 'The small figures are the price alone. Each payout is put back into the same trust, also the part that is your own money coming back. '
            : 'The small figures are what dividends added. Each one is put back into the same stock. '}
          Taxes are left out.
        </p>
      )}
      {isTrusts && !prices && (
        <p className="text-xs text-muted-foreground">
          This is the price alone. Trusts pay out most of what they earn, so it leaves out a large
          part of what their owners got.
        </p>
      )}
      {late.map(({ name, from }) => (
        <p key={name} className="text-xs text-muted-foreground">
          {from
            ? `${name} has paid out since ${formatDate(Date.parse(from))} only. Before that, just its price counts here.`
            : `${name} hasn't paid anything out yet, so just its price counts here.`}
        </p>
      ))}
      {isEtfs && (
        <p className="text-xs text-muted-foreground">
          The yearly fee is already taken off these prices. What a fund pays out to its owners
          isn&apos;t included.
        </p>
      )}
      {isShortened && (
        <p className="text-xs text-muted-foreground">
          Starts on {start}, as not every {noun} has older prices.
        </p>
      )}
    </div>
  )
}

/** The result in words: who gained most, and who was easiest to hold. */
function Summary({
  compared,
  performance: { stocks },
  prices,
  start,
}: {
  compared: Compared[]
  performance: Performance
  prices: Performance | null
  start: string
}) {
  const rows = compared.map(({ instrument }, i) => ({
    name: fullName(instrument),
    change: stocks[i]!.changes.at(-1)!,
    worstFall: stocks[i]!.worstFall,
    priceChange: (prices?.stocks ?? stocks)[i]!.changes.at(-1)!,
  }))
  const included = prices && ` with ${areTrusts(compared) ? 'payouts' : 'dividends'}`
  const best = rows.reduce((a, b) => (b.change > a.change ? b : a))
  const bestPrice = rows.reduce((a, b) => (b.priceChange > a.priceChange ? b : a))
  const calmest = rows.reduce((a, b) => (b.worstFall > a.worstFall ? b : a))
  // Funds of one index differ by less than what is shown, so none of them did better
  const isSame = (values: number[]) => new Set(values.map(formatGrowth)).size === 1
  const isSameChange = isSame(rows.map(({ change }) => change))
  const isSameFall = isSame(rows.map(({ worstFall }) => worstFall))
  const fall = formatGrowth(calmest.worstFall).replace('−', '')
  return (
    <div
      className={`flex items-center rounded-lg border bg-inset px-3 py-2.5 text-xs leading-relaxed text-secondary-foreground ${summaryHeight}`}
    >
      <p>
        <strong className="font-semibold text-primary">In plain words:</strong> since {start},{' '}
        {isSameChange ? (
          <>
            all of them did the same ({formatGrowth(best.change)}
            {included}).{' '}
          </>
        ) : (
          <>
            {best.name} {best.change >= 0 ? 'gained the most' : 'lost the least'} (
            {formatGrowth(best.change)}
            {included}). {bestPrice !== best && `By price alone, ${bestPrice.name} was ahead. `}
          </>
        )}
        {isSameFall
          ? `At worst, each was ${fall} below an earlier high.`
          : `${calmest === best && !isSameChange ? 'It also' : calmest.name} had the calmest ride: at worst it was ${fall} below an earlier high.`}{' '}
        A strong past doesn&apos;t mean a strong future.
      </p>
    </div>
  )
}
