import { CheckIcon, XIcon } from 'lucide-react'
import { useDeferredValue, type ReactNode } from 'react'

import { useOutlook } from '@/data/queries/outlook'
import { formatPercent, formatPrice } from '@/lib/format/numbers'
import { formatCandleTime } from '@/lib/format/times'
import { explain, type TermId } from '@/lib/glossary'
import { parseSymbol } from '@/lib/market/symbols'
import type { Horizon } from '@/lib/schemas/chart'
import type { Market } from '@/lib/schemas/market-data'
import { placeInZone, type Outlook } from '@/lib/signals/outlook'
import type { Condition, TrendLine } from '@/lib/signals/rules'
import type { Zone } from '@/lib/signals/trades'
import { useChartStore } from '@/stores/chart'
import { usePreferences } from '@/stores/preferences'
import { HelpTip } from '@/ui-lib/common/help-tip'
import { Panel } from '@/ui-lib/common/panel'
import { SectionBoundary } from '@/ui-lib/common/section-boundary'
import { cn } from '@/ui-lib/utils'

import { BuyZoneSkeleton } from './buy-zone-skeleton'
import { panelHeight, tileRow, tileSize } from './layout'

/** In step with `signalRules` in `lib/signals/rules.ts`. */
const wording: Record<Horizon, { label: string; candle: string; hold: string; terms: TermId[] }> = {
  day: { label: 'Day', candle: '5-minute candle', hold: 'Same day', terms: ['vwap'] },
  month: { label: 'Month', candle: 'day', hold: '15 days', terms: ['ema'] },
  year: { label: 'Year', candle: 'week', hold: '52 weeks', terms: ['ema', 'sma'] },
}

const lineNames: Record<TrendLine, string> = {
  close: 'Close',
  vwap: 'VWAP',
  ema20: 'EMA 20',
  ema50: 'EMA 50',
  sma200: 'SMA 200',
}

/** The range of prices where the setup of the chosen horizon would buy, or why there is none. */
export function BuyZonePanel({ symbol }: { symbol: string }) {
  const horizon = useChartStore((state) => state.horizon)
  // Deferred, so the old zone stays visible until the new candles have loaded
  const shownSymbol = useDeferredValue(symbol)
  const shownHorizon = useDeferredValue(horizon)
  const isChanging = shownSymbol !== symbol || shownHorizon !== horizon
  return (
    <Panel
      title={`Buy zone · ${wording[shownHorizon].label}`}
      help={<HelpTip terms={explain('buyZone', 'pullback')} />}
    >
      <SectionBoundary
        errorTitle="Couldn't load the buy zone"
        skeleton={<BuyZoneSkeleton />}
        resetKey={`${shownSymbol} ${shownHorizon}`}
      >
        <div
          aria-busy={isChanging}
          className={cn('transition-opacity', isChanging && 'opacity-50')}
        >
          <CurrentOutlook symbol={shownSymbol} horizon={shownHorizon} />
        </div>
      </SectionBoundary>
    </Panel>
  )
}

function CurrentOutlook({ symbol, horizon }: { symbol: string; horizon: Horizon }) {
  const { outlook, price } = useOutlook(symbol, horizon)
  const level = usePreferences((state) => state.level)
  const { market } = parseSymbol(symbol)
  const { conditions } = outlook
  return (
    <div className={cn('flex flex-col gap-4 p-4 text-sm', panelHeight[level])}>
      {outlook.status === 'zone' ? (
        <ZoneDetails zone={outlook.zone} price={price} market={market} horizon={horizon} />
      ) : (
        <div className="grid gap-1.5">
          <p className="text-xl font-semibold">No buy zone now</p>
          <p className="text-secondary-foreground">{whyNot(outlook, market, horizon)}</p>
        </div>
      )}
      {/* Outside trading hours the conditions start over with the next session */}
      {conditions.length > 0 && outlook.status !== 'out-of-hours' && (
        <Conditions conditions={conditions} market={market} horizon={horizon} />
      )}
      {level === 'beginner' && (
        <p className="rounded-lg border bg-inset px-3 py-2.5 text-xs leading-relaxed text-secondary-foreground">
          <strong className="font-semibold text-primary">The idea:</strong> wait for a small dip
          while the price is rising, instead of buying after a jump. The stop-loss limits the damage
          when the rise ends, which happens often.
        </p>
      )}
      <p className="mt-auto text-xs text-muted-foreground">
        A fixed rule applied to past prices, the same for every stock. Not advice to buy.
      </p>
    </div>
  )
}

function whyNot(
  outlook: Exclude<Outlook, { status: 'zone' }>,
  market: Market,
  horizon: Horizon,
): string {
  const { candle } = wording[horizon]
  if (outlook.status === 'too-little-history') {
    return 'There are too few past prices to work out the averages it needs.'
  }
  if (outlook.status === 'out-of-hours') {
    const time = formatCandleTime(outlook.resumesAt, '5m', market)
    return `Day zones leave out the first 15 and last 30 minutes of a session. The next one can appear from ${time}.`
  }
  const failed = outlook.conditions.find(({ isMet }) => !isMet)!
  if (failed.line === 'close') {
    const level = `${lineNames[failed.above]} (${formatPrice(failed.level, market)})`
    return `This setup only buys while the price is rising. It needs a ${candle} that closes above ${level}.`
  }
  return `This setup only buys in an uptrend. The short average, ${lineNames[failed.line]}, is still below the long one, ${lineNames[failed.above]}.`
}

const places = {
  above: { text: 'The price is above the zone', edge: 'top' },
  inside: { text: 'The price is inside the zone', edge: null },
  below: { text: 'The price has fallen through the zone', edge: 'bottom' },
  stopped: { text: 'The price is below the stop-loss, so this setup has failed', edge: null },
} as const

function ZoneDetails({
  zone,
  price,
  market,
  horizon,
}: {
  zone: Zone
  price: number
  market: Market
  horizon: Horizon
}) {
  const { top, bottom, stop, target } = zone
  const { text, edge } = places[placeInZone(price, zone)]
  const fromTop = (value: number) => formatPercent(value / top - 1)
  return (
    <>
      <div className="grid gap-1.5">
        <p className="font-mono text-xl font-semibold text-primary">
          {formatPrice(bottom, market)} – {formatPrice(top, market)}
        </p>
        <p className="text-secondary-foreground">
          {text}
          {edge && <span className="font-mono"> ({formatPercent(price / zone[edge] - 1)})</span>}.
        </p>
      </div>
      <dl className={tileRow}>
        <Tile
          label="Stop-loss"
          term="stopLoss"
          value={formatPrice(stop, market)}
          note={fromTop(stop)}
          className="text-down"
        />
        <Tile
          label="Target"
          term="target"
          value={formatPrice(target, market)}
          note={fromTop(target)}
          className="text-up"
        />
        <Tile label="Holding" term="longestHold" value={wording[horizon].hold} note="at most" />
      </dl>
    </>
  )
}

function Tile({
  label,
  term,
  value,
  note,
  className,
}: {
  label: string
  term: TermId
  value: string
  note?: ReactNode
  /** Colour of the value */
  className?: string
}) {
  return (
    <div className={cn('grid content-start gap-1 rounded-lg border bg-inset p-2.5', tileSize)}>
      <dt className="flex items-center gap-1 text-2xs text-muted-foreground">
        {label}
        <HelpTip terms={explain(term)} />
      </dt>
      <dd className={cn('font-mono text-xs font-semibold', className)}>{value}</dd>
      {note && <dd className="font-mono text-2xs text-muted-foreground">{note}</dd>}
    </div>
  )
}

/** What has to be true for a zone to appear, and whether it is. */
function Conditions({
  conditions,
  market,
  horizon,
}: {
  conditions: Condition[]
  market: Market
  horizon: Horizon
}) {
  const { candle, terms } = wording[horizon]
  return (
    <div className="grid gap-2">
      <div className="flex items-center gap-1.5">
        <h3 className="text-xs text-muted-foreground">
          Is the price rising? Last finished {candle}:
        </h3>
        <HelpTip terms={explain(...terms)} />
      </div>
      <ul className="grid gap-2">
        {conditions.map(({ line, above, value, level, isMet }) => {
          const Icon = isMet ? CheckIcon : XIcon
          return (
            <li key={line} className="flex gap-2">
              <Icon
                aria-hidden
                className={cn('mt-0.5 size-4 shrink-0', isMet ? 'text-up' : 'text-down')}
              />
              <div>
                <p>
                  {lineNames[line]} {isMet ? 'is above' : "isn't above"} {lineNames[above]}
                </p>
                <p className="font-mono text-xs text-muted-foreground">
                  {formatPrice(value, market)} {isMet ? '>' : '≤'} {formatPrice(level, market)}
                </p>
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
