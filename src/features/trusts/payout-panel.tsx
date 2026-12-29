import { useLiveQuotes } from '@/data/queries/quotes'
import { useTrustProfile } from '@/data/queries/trust'
import { formatPrice, formatRoundMoney, formatRoughShare, formatShare } from '@/lib/format/numbers'
import { formatDate } from '@/lib/format/times'
import { explain } from '@/lib/glossary'
import { trustNoun } from '@/lib/market/instruments'
import { markets } from '@/lib/market/markets'
import { marketDate } from '@/lib/market/sessions'
import type { Market, Trust, TrustPayout } from '@/lib/schemas/market-data'
import { parseAmount } from '@/lib/signals/risk'
import { kindWords, ownMoneyReason, payoutYearName, unitOf } from '@/lib/valuation/payout-words'
import {
  lastYearOf,
  newestSplit,
  payoutYears,
  splitOf,
  type PayoutSplit,
} from '@/lib/valuation/payouts'
import { usePreferences, type Level } from '@/stores/preferences'
import { useRiskStore } from '@/stores/risk'
import { ChangingPanel } from '@/ui-lib/common/changing-panel'
import { HelpTip } from '@/ui-lib/common/help-tip'
import { MoneyField } from '@/ui-lib/common/money-field'
import { Skeleton } from '@/ui-lib/primitives/skeleton'
import { cn } from '@/ui-lib/utils'

const columns = 'grid grid-cols-1 gap-x-8 gap-y-6 p-4 text-sm lg:grid-cols-2'
/** Years with a bar */
const YEARS = 5
/** Payouts in the table */
const LATEST = 5

// Earned money has the main colour, one's own money is grey. A label always says the same.
const earnedColour = 'bg-primary'
const ownColour = 'bg-muted-foreground'

/** What a REIT or an InvIT pays, and how much of that is the investor's own money. */
export const PayoutPanel = ({ trust }: { trust: Trust }) => (
  <ChangingPanel
    item={trust}
    itemKey={({ symbol }) => symbol}
    title="What it pays you"
    help={<HelpTip terms={explain('trustPayout', 'ownMoneyBack', 'payoutYield')} />}
    errorTitle="Couldn't load the payouts"
    skeleton={<PayoutSkeleton />}
  >
    {(shown) => <Payouts trust={shown} />}
  </ChangingPanel>
)

/** The usual heights. They differ a little between trusts, by the number of parts and payouts. */
const skeletonHeights: Record<Level, { split: string; years: string }> = {
  beginner: { split: 'h-[50.25rem] sm:h-[28.5rem] lg:h-[35.375rem]', years: 'h-[35.375rem]' },
  pro: { split: 'h-[34.5rem] sm:h-[20.5rem] lg:h-[31.625rem]', years: 'h-[31.625rem]' },
}

function PayoutSkeleton() {
  const level = usePreferences((state) => state.level)
  return (
    <div className={columns}>
      <Skeleton className={skeletonHeights[level].split} />
      <Skeleton className={skeletonHeights[level].years} />
    </div>
  )
}

function Payouts({ trust }: { trust: Trust }) {
  const { symbol, market } = trust
  const { payouts, payoutsPerYear } = useTrustProfile(symbol)
  const { price, time } = useLiveQuotes([symbol])[0]!
  if (payouts.length === 0) {
    return (
      <p className="p-4 text-sm text-secondary-foreground">
        It hasn&apos;t paid anything out yet. A new {trustNoun(trust)} usually starts within a few
        months.
      </p>
    )
  }
  const newest = newestSplit(payouts, payoutsPerYear, market)
  return (
    <div className={columns}>
      <div className="grid content-start gap-5">
        <Summary
          trust={trust}
          price={price}
          year={lastYearOf(payouts, payoutsPerYear, marketDate(time, market))}
          newest={newest}
        />
        {newest && <Split {...newest} market={market} />}
      </div>
      <div className="grid content-start gap-5">
        <Years payouts={payouts} perYear={payoutsPerYear} market={market} />
        <Latest payouts={payouts} market={market} />
      </div>
    </div>
  )
}

/** The yield in a sentence, and what it is in the user's own money. */
function Summary({
  trust,
  price,
  year: { count, total, isFull },
  newest,
}: {
  trust: Trust
  price: number
  year: ReturnType<typeof lastYearOf>
  newest: ReturnType<typeof newestSplit>
}) {
  const { market } = trust
  // The same amount as in the risk check
  const invest = useRiskStore((state) => state.amounts[market].invest)
  const change = useRiskStore((state) => state.change)
  const ownShare = newest?.split.ownShare
  const money = (amount: number) => formatRoundMoney(amount, market)
  const paid = invest === null ? null : (invest / price) * total
  return (
    <div className="grid gap-4">
      <div className="grid gap-1.5">
        {isFull ? (
          <p className="text-xl font-semibold">
            <span className="font-mono">{formatShare(total / price)}</span> of its price in a year
            {ownShare !== undefined && ownShare > 0 && (
              <>
                , <span className="font-mono">{formatShare((total * (1 - ownShare)) / price)}</span>{' '}
                without your own money
              </>
            )}
          </p>
        ) : (
          <p className="text-xl font-semibold">
            {count === 0
              ? 'No payout in the last twelve months'
              : 'Not a full year of payouts to judge it by'}
          </p>
        )}
        <p className="text-secondary-foreground">
          {count > 0 && (
            <>
              It paid <span className="font-mono">{formatPrice(total, market)}</span> per{' '}
              {unitOf(market)} in the last twelve months, in {count}{' '}
              {count === 1 ? 'payout' : 'payouts'}.{' '}
            </>
          )}
          {isFull && ownShare === 0 && 'None of that was your own money coming back. '}
          The next ones can be smaller.
        </p>
      </div>
      {isFull && (
        <div className="grid gap-3 rounded-lg border bg-inset p-3 sm:grid-cols-[12rem_1fr] sm:items-center">
          {/* A new market has its own currency and amount */}
          <MoneyField
            key={market}
            label="If you had put in"
            value={invest}
            sign={formatRoundMoney(0, market).replace('0', '')}
            locale={markets[market].locale}
            parse={parseAmount}
            onChange={(amount) => change(market, { invest: amount })}
          />
          <p aria-live="polite" className="text-secondary-foreground">
            {paid === null ? (
              'Enter an amount to see what that is in money.'
            ) : (
              <>
                At the price now, a year like the last one pays about{' '}
                <strong className="font-semibold text-foreground">{money(paid)}</strong> before tax
                {ownShare !== undefined && ownShare > 0
                  ? `. About ${money(paid * (1 - ownShare))} of it is earned, and ${money(paid * ownShare)} is your own money.`
                  : '.'}
              </>
            )}
          </p>
        </div>
      )}
    </div>
  )
}

function Split({
  split: { parts, ownShare },
  endDate,
  market,
}: {
  split: PayoutSplit
  /** The year it is from. Null for the last twelve months. */
  endDate: string | null
  market: Market
}) {
  const level = usePreferences((state) => state.level)
  const part = (share: number) => formatPrice(100 * share, market)
  return (
    <section aria-label="What it is made of" className="grid gap-3">
      <div className="grid gap-1">
        <div className="flex items-center gap-1.5">
          <h3 className="font-semibold">What it is made of</h3>
          <HelpTip terms={explain('payoutParts')} />
        </div>
        <p className="text-secondary-foreground">
          Of every {formatRoundMoney(100, market)} paid out{' '}
          {endDate ? `in ${payoutYearName(endDate, market)}` : 'in the last twelve months'},{' '}
          {ownShare > 0 ? (
            <>
              <strong className="font-semibold text-foreground">
                {part(ownShare)} was your own money coming back
              </strong>{' '}
              and {part(1 - ownShare)} was earned.
            </>
          ) : (
            'all of it was earned.'
          )}
        </p>
      </div>
      <div aria-hidden className="flex h-3 gap-0.5 overflow-hidden rounded-full">
        <div className={earnedColour} style={{ width: `${(1 - ownShare) * 100}%` }} />
        <div className={ownColour} style={{ width: `${ownShare * 100}%` }} />
      </div>
      <ul className="grid gap-2">
        {parts.map(({ kind, share }) => (
          <li key={kind} className="grid grid-cols-[auto_1fr_auto] items-baseline gap-x-2.5">
            <span
              aria-hidden
              className={cn('size-2.5 rounded-xs', kind === 'ownMoney' ? ownColour : earnedColour)}
            />
            <span className="font-medium">{kindWords[kind].name}</span>
            <span className="font-mono">{formatShare(share)}</span>
            {level === 'beginner' && (
              <span className="col-start-2 text-xs text-muted-foreground">
                {kindWords[kind].meaning}
              </span>
            )}
          </li>
        ))}
      </ul>
      {level === 'beginner' && ownShare > 0 && (
        <p className="rounded-lg border bg-inset px-3 py-2.5 text-xs leading-relaxed text-secondary-foreground">
          <strong className="font-semibold text-primary">Why your own money comes back:</strong>{' '}
          {ownMoneyReason[market]}
        </p>
      )}
      <p className="text-xs text-muted-foreground">
        {endDate
          ? `US trusts say in January what the payouts of the year before were made of, so this is the split of ${payoutYearName(endDate, market)}. `
          : ''}
        Each part can be taxed differently.
      </p>
    </section>
  )
}

function Years({
  payouts,
  perYear,
  market,
}: {
  payouts: TrustPayout[]
  perYear: number
  market: Market
}) {
  const years = payoutYears(payouts, perYear, market).slice(-YEARS)
  const highest = Math.max(...years.map(({ total }) => total))
  const hasUnknown = years.some(({ split }) => !split)
  const hasOwn = years.some(({ split }) => split && split.ownShare > 0)
  return (
    <section aria-label="Payouts by year" className="grid gap-2">
      <h3 className="font-semibold">
        Payouts by year{' '}
        <span className="text-xs font-normal text-muted-foreground">
          Per {unitOf(market)}
          {market === 'IN' && ', years end in March'}
        </span>
      </h3>
      <div className="rounded-xl border bg-inset px-2 py-3 sm:px-3">
        <ol className="flex h-48 gap-1">
          {years.map(({ endDate, total, split, isFull }, i) => {
            const own = split?.ownShare ?? 0
            const part = isFull ? '' : i === years.length - 1 ? 'so far' : 'part of it'
            return (
              <li key={endDate} className="flex min-w-0 flex-1 flex-col items-center text-xs">
                <span className="sr-only">
                  {payoutYearName(endDate, market)}
                  {part && `, ${part}`}: {formatPrice(total, market)},{' '}
                  {split
                    ? `${formatRoughShare(own)} of it your own money`
                    : 'not known yet what it was made of'}
                </span>
                <div
                  aria-hidden
                  className="flex min-h-0 w-full flex-1 flex-col items-center justify-end"
                >
                  <span className="font-mono whitespace-nowrap">{formatPrice(total, market)}</span>
                  {/* The rest of the height is for the figure above the bar */}
                  <div
                    className="mt-1 flex w-3/5 max-w-12 flex-col gap-0.5 overflow-hidden rounded-t"
                    style={{ height: `${(total / highest) * 82}%` }}
                  >
                    {split ? (
                      <>
                        {own > 0 && (
                          <div className={ownColour} style={{ height: `${own * 100}%` }} />
                        )}
                        {own < 1 && <div className={cn('flex-1', earnedColour)} />}
                      </>
                    ) : (
                      <div className="flex-1 rounded-t border border-b-0 border-dashed border-primary bg-primary/15" />
                    )}
                  </div>
                </div>
                <div aria-hidden className="w-full border-t pt-1.5 text-center">
                  <p className="font-medium">{payoutYearName(endDate, market)}</p>
                  <p className="h-4 text-muted-foreground">{part}</p>
                </div>
              </li>
            )
          })}
        </ol>
        <ul
          aria-hidden
          className="flex flex-wrap justify-center gap-x-4 gap-y-1 pt-2 text-xs text-muted-foreground"
        >
          <Key className={earnedColour}>Earned</Key>
          {hasOwn && <Key className={ownColour}>Your own money</Key>}
          {hasUnknown && (
            <Key className="border border-dashed border-primary bg-primary/15">Not known yet</Key>
          )}
        </ul>
      </div>
    </section>
  )
}

const Key = ({ className, children }: { className: string; children: string }) => (
  <li className="flex items-center gap-1.5">
    <span className={cn('size-2.5 rounded-xs', className)} />
    {children}
  </li>
)

function Latest({ payouts, market }: { payouts: TrustPayout[]; market: Market }) {
  return (
    <div className="grid gap-2">
      <table className="w-full">
        <caption className="pb-1 text-left font-semibold">Latest payouts</caption>
        <thead className="text-xs text-muted-foreground">
          <tr className="h-8 border-b [&_th]:font-medium">
            <th scope="col" className="text-left">
              <span className="flex items-center gap-1">
                Ex-date <HelpTip terms={explain('exDate')} />
              </span>
            </th>
            <th scope="col" className="text-right">
              Per {unitOf(market)}
            </th>
            <th scope="col" className="text-right">
              Your own money
            </th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {payouts
            .slice(-LATEST)
            .reverse()
            .map((payout) => {
              const split = splitOf([payout])
              return (
                <tr key={payout.exDate} className="h-9">
                  <td>{formatDate(Date.parse(payout.exDate))}</td>
                  <td className="text-right font-mono">{formatPrice(payout.amount, market)}</td>
                  <td className={cn('text-right', split ? 'font-mono' : 'text-muted-foreground')}>
                    {split ? formatRoughShare(split.ownShare) : 'Not known yet'}
                  </td>
                </tr>
              )
            })}
        </tbody>
      </table>
      <p className="text-xs text-muted-foreground">
        The amounts are simulated. What they are made of starts from what the trust last published.
        The price chart leaves payouts out.
      </p>
    </div>
  )
}
