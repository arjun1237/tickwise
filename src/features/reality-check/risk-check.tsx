import { useId, useState } from 'react'

import { useBuyZone } from '@/data/queries/outlook'
import { usePastFalls } from '@/data/queries/reality'
import { formatPercent, formatPrice, formatRoundMoney, formatShare } from '@/lib/format/numbers'
import { formatMonth } from '@/lib/format/times'
import { explain, type TermId } from '@/lib/glossary'
import { markets } from '@/lib/market/markets'
import { marketDate } from '@/lib/market/sessions'
import { parseSymbol } from '@/lib/market/symbols'
import type { Horizon } from '@/lib/schemas/chart'
import type { Market } from '@/lib/schemas/market-data'
import { gainToRecover, largestAmount, parseAmount, type PastFalls } from '@/lib/signals/risk'
import { usePreferences } from '@/stores/preferences'
import { useRiskStore } from '@/stores/risk'
import { HelpTip } from '@/ui-lib/common/help-tip'
import { Skeleton } from '@/ui-lib/primitives/skeleton'
import { cn } from '@/ui-lib/utils'

import { HorizonPanel } from './horizon-panel'
import { riskHeight } from './layout'

/** In step with `riskRules` in `lib/signals/risk.ts`. */
const spans: Record<Horizon, string> = {
  day: 'one day',
  month: '15 trading days',
  year: '52 weeks',
}

/** What past falls of a stock would have done to the user's own money. */
export function RiskCheck({ symbol }: { symbol: string }) {
  return (
    <HorizonPanel
      title="Risk reality check"
      term="badStretch"
      errorTitle="Couldn't load the risk check"
      skeleton={<RiskSkeleton />}
      symbol={symbol}
    >
      {(shownSymbol, horizon) => <Result symbol={shownSymbol} horizon={horizon} />}
    </HorizonPanel>
  )
}

function RiskSkeleton() {
  const level = usePreferences((state) => state.level)
  return (
    <div className={cn('grid content-start gap-4 p-4', riskHeight[level])}>
      <Skeleton className="h-14" />
      <Skeleton className="h-16" />
      <Skeleton className="h-40" />
    </div>
  )
}

function Result({ symbol, horizon }: { symbol: string; horizon: Horizon }) {
  const { falls, price } = usePastFalls(symbol, horizon)
  const zone = useBuyZone(symbol, horizon)
  const level = usePreferences((state) => state.level)
  const { market } = parseSymbol(symbol)
  const { invest, limit } = useRiskStore((state) => state.amounts[market])
  if (!falls) {
    return (
      <p className={cn('p-4 text-sm text-secondary-foreground', riskHeight[level])}>
        There are too few past prices to say how far this stock can fall.
      </p>
    )
  }
  const span = spans[horizon]
  const since = formatMonth(marketDate(falls.since, market))
  const stop = zone && zone.stop / zone.top - 1
  return (
    <div className={cn('flex grow flex-col gap-4 p-4 text-sm', riskHeight[level])}>
      {/* A new market has its own currency and amounts */}
      <div key={market} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <AmountField label="Amount to invest" field="invest" market={market} />
        <AmountField label="Most I can accept to lose" field="limit" market={market} />
      </div>
      <div aria-live="polite" className="grid gap-1.5">
        <Verdict {...{ invest, limit, falls, market, price, span }} />
      </div>
      <table className="w-full text-xs">
        <caption className="pb-2 text-left text-muted-foreground">
          Lowest point within {span} of buying, since {since}.{' '}
          {stop !== null && 'The stop-loss is that of the buy zone now.'}
        </caption>
        <tbody className="[&_td]:border-t [&_td]:py-2 [&_td]:text-right [&_td]:font-mono [&_th]:border-t [&_th]:py-2 [&_th]:text-left [&_th]:font-normal">
          {level === 'pro' && (
            <Row name="Half of the time, below" fall={falls.usual} {...{ invest, market }} />
          )}
          <Row
            name="1 time in 20, below"
            term="badStretch"
            fall={falls.bad}
            {...{ invest, market }}
          />
          <Row name="The worst time" fall={falls.worst} {...{ invest, market }} />
          {stop !== null && (
            <Row
              name="If the stop-loss sells"
              term="stopLoss"
              fall={stop}
              {...{ invest, market }}
            />
          )}
        </tbody>
      </table>
      {level === 'beginner' && falls.worst < 0 && (
        <p className="text-secondary-foreground">
          <strong className="font-semibold text-primary">Getting back:</strong> after a fall like
          the worst one, it takes a gain of {formatShare(gainToRecover(falls.worst))} to be back
          where you started.
        </p>
      )}
      <p className="mt-auto text-xs text-muted-foreground">
        Before costs. The next fall can be worse than any in the past. Not advice on how much to
        invest.
      </p>
    </div>
  )
}

function Verdict({
  invest,
  limit,
  falls: { bad },
  market,
  price,
  span,
}: {
  invest: number | null
  limit: number | null
  falls: PastFalls
  market: Market
  price: number
  span: string
}) {
  const money = (amount: number) => formatRoundMoney(amount, market)
  if (invest === null || limit === null) {
    return <p className="text-secondary-foreground">Enter both amounts to see if they fit.</p>
  }
  const loss = -bad * invest
  const most = largestAmount(limit, bad)
  const shares = Math.floor(invest / price)
  const fits = loss <= limit
  return (
    <>
      <p className="text-xl font-semibold">
        {fits ? 'A bad stretch stays within your limit' : 'A bad stretch would pass your limit'}
      </p>
      <p className="text-secondary-foreground">
        After 1 of 20 past purchases, {money(invest)} was down by at least {money(loss)} at some
        point within {span}.{' '}
        {!fits && `To keep that within ${money(limit)}, the amount would be about ${money(most)}. `}
        {shares === 0
          ? `One share costs ${formatPrice(price, market)}, more than this amount.`
          : `${money(invest)} buys ${shares.toLocaleString(markets[market].locale)} ${shares === 1 ? 'share' : 'shares'} at the price now.`}
      </p>
    </>
  )
}

function Row({
  name,
  term,
  fall,
  invest,
  market,
}: {
  name: string
  term?: TermId
  fall: number
  invest: number | null
  market: Market
}) {
  return (
    <tr>
      <th scope="row">
        <span className="flex items-center gap-1">
          {name}
          {term && <HelpTip terms={explain(term)} />}
        </span>
      </th>
      <td className="text-down">{formatPercent(fall)}</td>
      <td className="font-semibold">
        {invest === null ? '–' : formatRoundMoney(fall * invest, market)}
      </td>
    </tr>
  )
}

function AmountField({
  label,
  field,
  market,
}: {
  label: string
  field: 'invest' | 'limit'
  market: Market
}) {
  const id = useId()
  const saved = useRiskStore((state) => state.amounts[market][field])
  const change = useRiskStore((state) => state.change)
  const grouped = (amount: number | null) =>
    amount === null ? '' : amount.toLocaleString(markets[market].locale)
  // What is being typed, until the field is left. Then the saved amount shows, with commas.
  const [draft, setDraft] = useState<string | null>(null)
  const isWrong = draft !== null && draft.trim() !== '' && parseAmount(draft) === null
  return (
    <div className="grid content-start gap-1">
      <label htmlFor={id} className="text-xs text-muted-foreground">
        {label}
      </label>
      <div className="flex items-center gap-1.5 rounded-lg border border-input bg-inset px-3 focus-within:ring-2 focus-within:ring-ring">
        <span aria-hidden className="text-muted-foreground">
          {formatRoundMoney(0, market).replace('0', '')}
        </span>
        <input
          id={id}
          inputMode="decimal"
          autoComplete="off"
          aria-invalid={isWrong}
          aria-describedby={isWrong ? `${id}-error` : undefined}
          value={draft ?? grouped(saved)}
          onChange={({ target }) => {
            setDraft(target.value)
            change(market, { [field]: parseAmount(target.value) })
          }}
          onBlur={() => setDraft(null)}
          className="h-9 w-full min-w-0 bg-transparent font-mono outline-none"
        />
      </div>
      {isWrong && (
        <p id={`${id}-error`} className="text-xs text-destructive">
          Enter a number above 0.
        </p>
      )}
    </div>
  )
}
