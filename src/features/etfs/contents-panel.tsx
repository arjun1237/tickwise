import { Link } from '@tanstack/react-router'
import { useState, type ReactNode } from 'react'

import { useEtfProfile } from '@/data/queries/etf'
import { useMarketQuotes } from '@/data/queries/market-quotes'
import { useLiveQuotes } from '@/data/queries/quotes'
import {
  formatExactCount,
  formatPrice,
  formatRoundMoney,
  formatShare,
  formatWeight,
} from '@/lib/format/numbers'
import { formatDate } from '@/lib/format/times'
import { explain } from '@/lib/glossary'
import { goldPerUnit, sectorWeights } from '@/lib/market/etf-contents'
import { indexMembers, weightOf } from '@/lib/market/index-moves'
import { dayChange } from '@/lib/market/overview'
import type { Etf, EtfProfile } from '@/lib/schemas/market-data'
import { Change } from '@/ui-lib/common/change'
import { ChangingPanel } from '@/ui-lib/common/changing-panel'
import { HelpTip } from '@/ui-lib/common/help-tip'
import { Button } from '@/ui-lib/primitives/button'
import { Skeleton } from '@/ui-lib/primitives/skeleton'

/** Companies shown at first */
const SHOWN = 8
const columns = 'grid grid-cols-1 gap-x-8 gap-y-5 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]'

/** What the money in an ETF is invested in. */
export const EtfContentsPanel = ({ etf }: { etf: Etf }) => (
  <ChangingPanel
    item={etf}
    itemKey={({ symbol }) => symbol}
    title="What's inside"
    help={<HelpTip terms={explain('fundContents')} />}
    errorTitle="Couldn't load what is inside"
    skeleton={
      <div className="grid gap-4 p-4">
        <Skeleton className="h-19" />
        <div className={columns}>
          <Skeleton className="h-96" />
          <Skeleton className="h-110" />
        </div>
      </div>
    }
  >
    {/* Another ETF starts with the short list again */}
    {(shown) => <Contents key={shown.symbol} etf={shown} />}
  </ChangingPanel>
)

function Contents({ etf }: { etf: Etf }) {
  const { companies, gold, tracks, fundHouse } = useEtfProfile(etf.symbol)
  return (
    <div className="grid grid-cols-1 gap-4 p-4 text-sm">
      <dl className="flex flex-wrap gap-x-8 gap-y-2">
        <Fact name="Follows">
          {tracks.symbol ? (
            <Link
              to="/indices/$index"
              params={{ index: tracks.symbol }}
              className="text-primary outline-none hover:underline focus-visible:underline"
            >
              {tracks.name}
            </Link>
          ) : (
            tracks.name
          )}
        </Fact>
        <Fact name="Run by">{fundHouse}</Fact>
      </dl>
      {companies && <Companies etf={etf} companies={companies} />}
      {gold && <Gold etf={etf} gold={gold} />}
      {!companies && !gold && (
        <p className="text-secondary-foreground">
          Tickwise doesn&apos;t know yet what this ETF holds. Its fund house publishes a list.
        </p>
      )}
    </div>
  )
}

const Fact = ({ name, children }: { name: string; children: ReactNode }) => (
  <div>
    <dt className="text-xs text-muted-foreground">{name}</dt>
    <dd className="font-semibold">{children}</dd>
  </div>
)

function Companies({
  etf,
  companies,
}: {
  etf: Etf
  companies: NonNullable<EtfProfile['companies']>
}) {
  const { market, symbol } = etf
  const [showAll, setShowAll] = useState(false)
  const rows = useMarketQuotes(market)
  const quote = useLiveQuotes([symbol])[0]!
  const members = indexMembers(companies, rows, quote)
  const covered = weightOf(members)
  const [first, second] = members
  const largest = first?.weight ?? 1
  const sectors = sectorWeights(members)
  const uncovered = companies.companyCount - members.length
  const partOf100 = (weight: number) => formatPrice(100 * weight, market)
  return (
    <>
      {first && second && (
        <p className="text-secondary-foreground">
          <strong className="font-semibold text-foreground">
            One unit holds a little of {formatExactCount(companies.companyCount, market)} companies.
          </strong>{' '}
          Of every {formatRoundMoney(100, market)} in it, {partOf100(first.weight)} is in{' '}
          {first.stock.name} and {partOf100(second.weight)} in {second.stock.name}.
        </p>
      )}
      <div className={columns}>
        <section aria-label="Largest companies" className="grid content-start gap-1">
          <div className="flex justify-between text-xs text-muted-foreground">
            <h3>Largest companies{uncovered > 0 && ' that Tickwise covers'}</h3>
            <span>Today · Part</span>
          </div>
          <ul>
            {members.slice(0, showAll ? undefined : SHOWN).map((member) => (
              <li key={member.stock.symbol} className="relative rounded-md py-1.5 hover:bg-accent">
                <div className="flex items-baseline justify-between gap-3">
                  <Link
                    to="/stocks/$symbol"
                    params={{ symbol: member.stock.symbol }}
                    // Stretched over the row, so all of it can be clicked
                    className="min-w-0 truncate font-medium outline-none after:absolute after:inset-0 focus-visible:after:rounded-md focus-visible:after:ring-2 focus-visible:after:ring-ring"
                  >
                    {member.stock.name}
                  </Link>
                  <span className="flex shrink-0 items-baseline gap-3 font-mono">
                    <Change ratio={dayChange(member.quote)} className="text-xs" />
                    <span className="w-12 text-right">{formatShare(member.weight)}</span>
                  </span>
                </div>
                <Bar part={member.weight / largest} />
              </li>
            ))}
          </ul>
          {members.length > SHOWN && (
            <Button
              variant="outline"
              size="sm"
              aria-expanded={showAll}
              onClick={() => setShowAll(!showAll)}
              className="mt-1 justify-self-start"
            >
              {showAll ? 'Show fewer' : `Show all ${members.length}`}
            </Button>
          )}
        </section>
        <section aria-label="Sectors" className="grid content-start gap-1">
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <h3>Sectors</h3>
            <HelpTip terms={explain('sector')} />
            <span className="ml-auto">Part of the fund</span>
          </div>
          <ul>
            {sectors.map(({ sector, weight }) => (
              <Sector key={sector} name={sector} weight={weight} largest={sectors[0]!.weight} />
            ))}
            {uncovered > 0 && (
              <li className="flex justify-between gap-3 border-t py-1.5 text-muted-foreground">
                {formatExactCount(uncovered, market)} companies not covered
                <span className="font-mono">{formatShare(1 - covered)}</span>
              </li>
            )}
          </ul>
        </section>
      </div>
      <p className="text-xs text-muted-foreground">
        Weights from the close on {formatDate(Date.parse(companies.weightsFrom))}. They are those of
        the index, as the fund copies it.
      </p>
    </>
  )
}

const Sector = ({ name, weight, largest }: { name: string; weight: number; largest: number }) => (
  <li className="py-1.5">
    <div className="flex justify-between gap-3">
      {name}
      <span className="font-mono">{formatShare(weight)}</span>
    </div>
    <Bar part={weight / largest} />
  </li>
)

const Bar = ({ part }: { part: number }) => (
  <div aria-hidden className="mt-1 h-1 rounded-full bg-border">
    <div className="h-full rounded-full bg-primary" style={{ width: `${part * 100}%` }} />
  </div>
)

function Gold({ etf, gold }: { etf: Etf; gold: NonNullable<EtfProfile['gold']> }) {
  const { price } = useLiveQuotes([etf.symbol])[0]!
  const { amount, unit } = goldPerUnit(gold.gramsPerUnit, etf.market)
  return (
    <div className="grid gap-3">
      <p className="text-secondary-foreground">
        <strong className="font-semibold text-foreground">
          Gold, and no companies. One unit stands for about {formatWeight(amount)}{' '}
          {unit === 'ounce' ? 'troy ounces' : 'grams'}.
        </strong>{' '}
        At {formatPrice(price, etf.market)} a unit, that is about{' '}
        {formatRoundMoney(price / amount, etf.market)} for{' '}
        {unit === 'ounce' ? 'an ounce' : 'a gram'}.
      </p>
      <ul className="grid gap-1.5 text-secondary-foreground">
        <li>The fund keeps gold bars in a vault, so you don&apos;t have to store or insure any.</li>
        <li>
          Gold earns nothing by itself. You only gain if somebody later pays more for it than you
          did.
        </li>
        <li>Its price often moves differently from shares, and it can also fall for years.</li>
      </ul>
      <p className="text-xs text-muted-foreground">
        The gold behind a unit shrinks slowly, as the fund sells some to pay its fee.
      </p>
    </div>
  )
}
