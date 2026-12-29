import { useLiveQuotes } from '@/data/queries/quotes'
import { useTrustFacts } from '@/data/queries/trust'
import { formatShare } from '@/lib/format/numbers'
import { explain } from '@/lib/glossary'
import { holdingWords, trustNoun } from '@/lib/market/instruments'
import { marketDate } from '@/lib/market/sessions'
import type { Market, TrustFacts } from '@/lib/schemas/market-data'
import { kindNames, payoutYearName } from '@/lib/valuation/payout-words'
import { payoutFigures, payoutKinds } from '@/lib/valuation/payouts'
import { HelpTip } from '@/ui-lib/common/help-tip'
import { Panel } from '@/ui-lib/common/panel'
import { SectionBoundary } from '@/ui-lib/common/section-boundary'
import { Skeleton } from '@/ui-lib/primitives/skeleton'
import { cn } from '@/ui-lib/utils'

import type { ComparedTrust } from './compared'
import { InstrumentLink } from './compared-link'
import { FigureTable, FigureTableSkeleton, type FigureRow } from './figure-table'

const layout = 'grid grid-cols-1 gap-x-8 gap-y-4 lg:grid-cols-[20rem_minmax(0,1fr)]'
/** In rem, for a trust with its bar */
const BAR = 4
/** Yield, yield without own money, number of payouts and where the split is from */
const FIXED_ROWS = 4
/** The kinds that payouts usually have */
const usualKinds: Record<Market, number> = { IN: 4, US: 3 }

// As on the page of a trust. The words beside a bar always say the same.
const earnedColour = 'bg-primary'
const ownColour = 'bg-muted-foreground'
const unknownColour = 'border border-dashed border-primary bg-primary/15'

type Column = {
  item: ComparedTrust
  facts: TrustFacts
  figures: ReturnType<typeof payoutFigures>
}

/** What each REIT or InvIT pays, and how much of that was earned. */
export function TrustPayoutsPanel({ compared }: { compared: ComparedTrust[] }) {
  return (
    <Panel
      title="Payouts"
      note="What they pay, and what it is made of"
      help={<HelpTip terms={explain('trustPayout', 'ownMoneyBack', 'payoutParts')} />}
    >
      <SectionBoundary
        errorTitle="Couldn't load the payouts"
        skeleton={<PayoutsSkeleton compared={compared} />}
        resetKey={compared.map(({ instrument }) => instrument.symbol).join()}
      >
        <TrustPayouts compared={compared} />
      </SectionBoundary>
    </Panel>
  )
}

const areMixed = (compared: ComparedTrust[]) =>
  new Set(compared.map(({ instrument }) => instrument.kind)).size > 1

function PayoutsSkeleton({ compared }: { compared: ComparedTrust[] }) {
  const count = compared.length
  const { market } = compared[0]!.instrument
  return (
    <div className="grid grid-cols-1 gap-4 p-4">
      <div className={layout}>
        <Skeleton style={{ height: `${count * BAR + 1.5}rem` }} />
        <FigureTableSkeleton count={FIXED_ROWS + usualKinds[market]} />
      </div>
      <div className="grid gap-1.5">
        {areMixed(compared) && <Skeleton className="h-[5rem] sm:h-[2rem]" />}
        <Skeleton
          className={market === 'US' ? 'h-[5rem] sm:h-[2rem] lg:h-[1rem]' : 'h-[2rem] sm:h-[1rem]'}
        />
      </div>
    </div>
  )
}

function TrustPayouts({ compared }: { compared: ComparedTrust[] }) {
  const { market } = compared[0]!.instrument
  const all = useTrustFacts(market)
  const quotes = useLiveQuotes(compared.map(({ instrument }) => instrument.symbol))
  const columns = compared.flatMap((item, i): Column[] => {
    const facts = all.find(({ symbol }) => symbol === item.instrument.symbol)
    if (!facts) return []
    const { price, time } = quotes[i]!
    return [{ item, facts, figures: payoutFigures(facts, market, price, marketDate(time, market)) }]
  })
  if (columns.length === 0) return <p className="p-4 text-sm">There are no payouts to compare.</p>

  const hasYear = columns.some(({ figures }) => figures.newest?.endDate)
  return (
    <div className="grid grid-cols-1 gap-4 p-4 text-sm">
      <div className={layout}>
        <Bars columns={columns} />
        <FigureTable
          label="Payouts side by side"
          columns={columns.map(({ item }) => ({ item, note: trustNoun(item.instrument) }))}
          rows={rowsOf(columns, market)}
        />
      </div>
      <div className="grid gap-1.5 text-xs text-muted-foreground">
        {areMixed(compared) && (
          <p>
            A REIT owns buildings, which can last for a very long time. An InvIT often runs roads or
            power lines for a fixed number of years only, so what it owns can be worth less each
            year. Part of a higher yield makes up for that.
          </p>
        )}
        <p>
          {hasYear &&
            'US trusts say in January what the payouts of the year before were made of, so the split is older than the yield. '}
          There is no yield without a full year of payouts, as it would look too low. The amounts
          are simulated.
        </p>
      </div>
    </div>
  )
}

function rowsOf(columns: Column[], market: Market): FigureRow[] {
  const kinds = payoutKinds.filter((kind) =>
    columns.some(({ figures }) => figures.newest?.split.parts.some((part) => part.kind === kind)),
  )
  return [
    {
      name: 'Payout yield',
      term: 'payoutYield',
      figures: columns.map(({ figures }) => yieldText(figures, figures.payoutYield)),
    },
    {
      name: 'Without own money',
      term: 'ownMoneyBack',
      figures: columns.map(({ figures }) => yieldText(figures, figures.earnedYield)),
    },
    {
      name: 'Payouts in a year',
      term: 'trustPayout',
      figures: columns.map(({ figures, facts }) => `${figures.count} of ${facts.payoutsPerYear}`),
    },
    ...kinds.map((kind): FigureRow => ({
      name: kind === 'ownMoney' ? 'Your own money' : kindNames[kind],
      term: kind === 'ownMoney' ? 'ownMoneyBack' : 'payoutParts',
      figures: columns.map(({ figures: { newest } }) => {
        if (!newest) return 'Not known'
        const part = newest.split.parts.find((found) => found.kind === kind)
        return part ? formatShare(part.share) : 'None'
      }),
    })),
    {
      name: 'Split is from',
      term: 'payoutParts',
      figures: columns.map(({ figures: { newest }, facts }) => {
        if (!newest) return 'Not known'
        if (newest.endDate) return payoutYearName(newest.endDate, market)
        const count = Math.min(facts.payouts.length, facts.payoutsPerYear)
        return `Last ${count}`
      }),
    },
  ]
}

function yieldText({ count, payoutYield }: Column['figures'], value: number | null) {
  if (value !== null) return formatShare(value)
  if (count === 0) return 'No payouts'
  return payoutYield === null ? 'Not a full year' : 'Not known'
}

/** One bar for each trust, split into what was earned and the investor's own money. */
function Bars({ columns }: { columns: Column[] }) {
  const splits = columns.map(({ figures }) => figures.newest?.split)
  return (
    <div>
      <ul aria-label="Earned and own money in the payouts">
        {columns.map(({ item, facts, figures: { count, newest } }) => {
          const own = newest?.split.ownShare
          return (
            <li
              key={item.instrument.symbol}
              className="grid content-start gap-1"
              style={{ height: `${BAR}rem` }}
            >
              <p className="flex items-baseline justify-between gap-3">
                <InstrumentLink compared={item} />
                <span className="text-xs whitespace-nowrap text-secondary-foreground">
                  {own === undefined && (count === 0 ? 'No payouts in a year' : 'Not known yet')}
                  {own === 0 && 'All of it earned'}
                  {own !== undefined && own > 0 && `${formatShare(own)} own money`}
                </span>
              </p>
              <div aria-hidden className="flex h-2.5 gap-0.5 overflow-hidden rounded-full">
                {own === undefined ? (
                  <div className={cn('flex-1 rounded-full', unknownColour)} />
                ) : (
                  <>
                    <div className={earnedColour} style={{ width: `${(1 - own) * 100}%` }} />
                    {own > 0 && <div className={ownColour} style={{ width: `${own * 100}%` }} />}
                  </>
                )}
              </div>
              <p className="truncate text-xs text-muted-foreground">
                {[trustNoun(item.instrument), facts.owns && holdingWords[facts.owns]]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            </li>
          )
        })}
      </ul>
      <ul aria-hidden className="flex flex-wrap gap-x-4 text-xs text-muted-foreground">
        <Key className={earnedColour}>Earned</Key>
        {splits.some((split) => split && split.ownShare > 0) && (
          <Key className={ownColour}>Your own money</Key>
        )}
        {splits.some((split) => !split) && <Key className={unknownColour}>Not known</Key>}
      </ul>
    </div>
  )
}

const Key = ({ className, children }: { className: string; children: string }) => (
  <li className="flex items-center gap-1.5">
    <span className={cn('size-2.5 rounded-xs', className)} />
    {children}
  </li>
)
