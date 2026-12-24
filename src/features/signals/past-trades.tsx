import { useState } from 'react'

import { useLatestPrice } from '@/data/queries/record'
import { formatPrice } from '@/lib/format/numbers'
import { formatCandleTime } from '@/lib/format/times'
import type { Horizon } from '@/lib/schemas/chart'
import type { Market } from '@/lib/schemas/market-data'
import { signalRules } from '@/lib/signals/rules'
import { resultOf, type OpenTrade, type Trade } from '@/lib/signals/trades'
import { Change } from '@/ui-lib/common/change'
import { Button } from '@/ui-lib/primitives/button'

import { FIRST_TRADES, TRADE_ROW } from './layout'
import { wording } from './wording'

const cell = 'px-3 whitespace-nowrap'
const heading = `${cell} text-left font-medium`

/** Every finished trade, newest first. */
export function PastTrades({
  trades,
  market,
  horizon,
}: {
  trades: Trade[]
  market: Market
  horizon: Horizon
}) {
  const [showAll, setShowAll] = useState(false)
  const { timeframe } = signalRules[horizon]
  const reasons = { stop: 'Stop-loss', target: 'Target', time: wording[horizon].timeUp }
  const newestFirst = trades.toReversed()
  const shown = showAll ? newestFirst : newestFirst.slice(0, FIRST_TRADES)
  const moment = (time: number, price: number) => (
    <td className={cell}>
      <span className="font-mono">{formatPrice(price, market)}</span>
      <span className="block text-2xs text-muted-foreground">
        {formatCandleTime(time, timeframe, market)}
      </span>
    </td>
  )
  return (
    <div className="grid grid-cols-1 gap-3">
      {/* Focusable, so the keyboard can scroll it on narrow screens and when all are shown */}
      <div
        role="region"
        aria-label="List of past trades"
        tabIndex={0}
        className="max-h-[32rem] overflow-auto rounded-xl border outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <table className="w-full border-separate border-spacing-0 text-xs">
          <thead className="text-muted-foreground [&_th]:sticky [&_th]:top-0 [&_th]:bg-inset">
            <tr style={{ height: TRADE_ROW }}>
              {/* First, so it is visible without scrolling on a phone */}
              <th className={heading}>Result</th>
              <th className={heading}>Bought</th>
              <th className={heading}>Sold</th>
              <th className={heading}>Why sold</th>
            </tr>
          </thead>
          <tbody className="[&_td]:border-t">
            {shown.map(({ boughtAt, soldAt, buyPrice, sellPrice, reason, result }) => (
              <tr key={boughtAt} style={{ height: TRADE_ROW }}>
                <td className={cell}>
                  <Change ratio={result} />
                </td>
                {moment(boughtAt, buyPrice)}
                {moment(soldAt, sellPrice)}
                <td className={cell}>{reasons[reason]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {trades.length > FIRST_TRADES && (
        <Button
          variant="outline"
          size="sm"
          className="justify-self-start"
          onClick={() => setShowAll(!showAll)}
        >
          {showAll ? 'Show fewer' : `Show all ${trades.length} trades`}
        </Button>
      )}
    </div>
  )
}

/** A trade that hasn't ended yet, so it isn't in the figures. */
export function UnfinishedTrade({
  trade: { boughtAt, buyPrice, stop, target },
  symbol,
  market,
  horizon,
}: {
  trade: OpenTrade
  symbol: string
  market: Market
  horizon: Horizon
}) {
  const price = useLatestPrice(symbol)
  const { timeframe, cost } = signalRules[horizon]
  return (
    <div className="grid gap-1 rounded-lg border bg-inset px-3 py-2.5 text-xs">
      <p className="flex flex-wrap items-baseline justify-between gap-x-3">
        <strong className="font-semibold">Still open, not counted yet</strong>
        {price !== null && (
          <span>
            So far <Change ratio={resultOf(buyPrice, price, cost[market])} />
          </span>
        )}
      </p>
      <p className="text-muted-foreground">
        Bought at <span className="font-mono">{formatPrice(buyPrice, market)}</span> (
        {formatCandleTime(boughtAt, timeframe, market)}). Stop-loss{' '}
        <span className="font-mono">{formatPrice(stop, market)}</span>, target{' '}
        <span className="font-mono">{formatPrice(target, market)}</span>.
      </p>
    </div>
  )
}
