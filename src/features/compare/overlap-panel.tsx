import { useSuspenseQuery } from '@tanstack/react-query'
import { useState, type ReactNode } from 'react'

import { useEtfProfiles } from '@/data/queries/etf'
import { stocksQuery } from '@/data/queries/stocks'
import { formatExactCount, formatFee, formatShare } from '@/lib/format/numbers'
import { formatDate } from '@/lib/format/times'
import { explain } from '@/lib/glossary'
import { choosePair } from '@/lib/market/comparison'
import { overlapOf, pairsOf, type Overlap } from '@/lib/market/etf-overlap'
import { parseSymbol } from '@/lib/market/symbols'
import type { EtfProfile, Market } from '@/lib/schemas/market-data'
import { HelpTip } from '@/ui-lib/common/help-tip'
import { Panel } from '@/ui-lib/common/panel'
import { SectionBoundary } from '@/ui-lib/common/section-boundary'
import { Button } from '@/ui-lib/primitives/button'
import { Skeleton } from '@/ui-lib/primitives/skeleton'
import { cn } from '@/ui-lib/utils'

import type { ComparedEtf } from './compared'
import { InstrumentLink, LineKey } from './compared-link'

/** Companies shown at first */
const SHOWN = 6
/** Named companies that only one of the two holds */
const NAMED = 3
const layout = 'grid grid-cols-1 gap-x-8 gap-y-5 p-4 text-sm'
const withPairs = 'lg:grid-cols-[20rem_minmax(0,1fr)]'
/** In rem, for a button with a pair */
const PAIR = 3.25

const tickerOf = ({ instrument }: ComparedEtf) => parseSymbol(instrument.symbol).ticker

type CompanyOverlap = Extract<Overlap, { kind: 'companies' }>
type Fund = ComparedEtf & { profile: EtfProfile }

interface OverlapPanelProps {
  compared: ComparedEtf[]
  /** The two symbols from the address, or nothing for the first two */
  wanted: string[]
  onPairChange: (pair: string[]) => void
}

/** How much of the money in two ETFs is in the same companies. */
export function OverlapPanel({ compared, ...choice }: OverlapPanelProps) {
  if (compared.length < 2) return null
  return (
    <Panel
      title="Overlap"
      note="How much of two funds is the same"
      help={<HelpTip terms={explain('fundOverlap')} />}
    >
      <SectionBoundary
        errorTitle="Couldn't load what is inside"
        skeleton={<OverlapSkeleton count={compared.length} />}
        resetKey={compared.map(({ instrument }) => instrument.symbol).join()}
      >
        <Overlaps compared={compared} {...choice} />
      </SectionBoundary>
    </Panel>
  )
}

function OverlapSkeleton({ count }: { count: number }) {
  const pairs = (count * (count - 1)) / 2
  return (
    <div className={cn(layout, count > 2 && withPairs)}>
      {count > 2 && <Skeleton style={{ height: `${pairs * PAIR}rem` }} />}
      <Skeleton className="h-[24rem]" />
    </div>
  )
}

function Overlaps({ compared, wanted, onPairChange }: OverlapPanelProps) {
  const symbols = compared.map(({ instrument }) => instrument.symbol)
  const profiles = useEtfProfiles(symbols)
  const funds = compared.map((item, i): Fund => ({ ...item, profile: profiles[i]! }))
  const chosen = choosePair(wanted, symbols)!
  const pairs = pairsOf(funds).map((pair) => ({
    pair,
    overlap: overlapOf(pair[0].profile, pair[1].profile),
    // An address can name them the other way round
    isChosen: pair.every(({ instrument }) => chosen.includes(instrument.symbol)),
  }))
  const shown = pairs.find(({ isChosen }) => isChosen)!
  return (
    <div className={cn(layout, pairs.length > 1 && withPairs)}>
      {pairs.length > 1 && (
        <ul aria-label="Pairs of ETFs" className="grid content-start gap-1">
          {pairs.map(({ pair, overlap, isChosen }) => {
            const pairSymbols = pair.map(({ instrument }) => instrument.symbol)
            return (
              <li key={pairSymbols.join()}>
                <button
                  type="button"
                  aria-pressed={isChosen}
                  onClick={() => onPairChange(pairSymbols)}
                  style={{ minHeight: `${PAIR - 0.25}rem` }}
                  className="grid w-full cursor-pointer content-center gap-1.5 rounded-lg border border-transparent px-3 py-1.5 text-left outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring aria-pressed:border-primary aria-pressed:bg-inset"
                >
                  <span className="flex flex-wrap items-center justify-between gap-x-3">
                    <span className="flex items-center gap-1.5 font-medium">
                      <LineKey slot={pair[0].slot} />
                      {tickerOf(pair[0])}
                      <span className="font-normal text-muted-foreground">and</span>
                      <LineKey slot={pair[1].slot} />
                      {tickerOf(pair[1])}
                    </span>
                    <span className="text-xs text-secondary-foreground">{shortText(overlap)}</span>
                  </span>
                  <Bar overlap={overlap} />
                </button>
              </li>
            )
          })}
        </ul>
      )}
      <Pair
        // Another pair starts with the short list again
        key={shown.pair.map(({ instrument }) => instrument.symbol).join()}
        pair={shown.pair}
        overlap={shown.overlap}
      />
    </div>
  )
}

/** For the list of pairs */
function shortText(overlap: Overlap) {
  switch (overlap.kind) {
    case 'sameIndex':
      return 'Same index'
    case 'bothGold':
      return 'Both gold'
    case 'nothing':
      return 'Nothing shared'
    case 'unknown':
      return 'Not known'
    case 'companies':
      return isExact(overlap)
        ? formatShare(overlap.atLeast)
        : `At least ${formatShare(overlap.atLeast)}`
  }
}

/** Whether the companies that aren't covered make a difference that shows. */
const isExact = ({ atLeast, atMost }: CompanyOverlap) =>
  formatShare(atLeast) === formatShare(atMost)

/** Shared on the left, then what could be shared as well. The words beside it say the same. */
function Bar({ overlap, className }: { overlap: Overlap; className?: string }) {
  const [sure, possible] =
    overlap.kind === 'companies'
      ? [overlap.atLeast, overlap.atMost]
      : overlap.kind === 'sameIndex' || overlap.kind === 'bothGold'
        ? [1, 1]
        : [0, 0]
  return (
    <span
      aria-hidden
      className={cn('flex h-1.5 overflow-hidden rounded-full bg-border', className)}
    >
      <span className="bg-primary" style={{ width: `${sure * 100}%` }} />
      <span className="bg-primary/40" style={{ width: `${(possible - sure) * 100}%` }} />
    </span>
  )
}

function Pair({ pair, overlap }: { pair: [Fund, Fund]; overlap: Overlap }) {
  const [a, b] = pair
  return (
    <div className="grid grid-cols-1 content-start gap-4">
      <p className="flex flex-wrap items-center gap-x-2">
        <InstrumentLink compared={a} />
        <span className="text-muted-foreground">and</span>
        <InstrumentLink compared={b} />
      </p>
      {overlap.kind === 'companies' ? (
        <Companies pair={pair} overlap={overlap} />
      ) : (
        <Statement {...wordsFor(overlap.kind, pair)} />
      )}
    </div>
  )
}

const Statement = ({ title, children }: { title: string; children: ReactNode }) => (
  <div className="grid gap-1.5">
    <p className="text-xl font-semibold">{title}</p>
    <p className="max-w-prose text-secondary-foreground">{children}</p>
  </div>
)

/** For pairs that need no list of companies */
function wordsFor(kind: Exclude<Overlap['kind'], 'companies'>, [a, b]: [Fund, Fund]) {
  const [feeA, feeB] = [a, b].map(({ profile }) => formatFee(profile.yearlyFee))
  const fees =
    feeA === feeB
      ? `Both charge ${feeA} a year.`
      : `What differs is mainly the fee: ${feeA} a year for ${tickerOf(a)} and ${feeB} for ${tickerOf(b)}.`
  switch (kind) {
    case 'sameIndex':
      return {
        title: 'Practically the same',
        children: `Both follow ${a.profile.tracks.name}, so they hold the same things with about the same weights. Owning both spreads your money no further than owning one. ${fees}`,
      }
    case 'bothGold':
      return {
        title: 'Both hold gold',
        children: `Their prices follow the price of gold, so they rise and fall together. Owning both spreads your money no further than owning one. ${fees}`,
      }
    case 'nothing': {
      const [gold, other] = a.profile.gold ? [a, b] : [b, a]
      return {
        title: 'Nothing in common',
        children: `${tickerOf(gold)} holds gold and ${tickerOf(other)} holds companies. Their prices often move differently, but both can fall at the same time.`,
      }
    }
    case 'unknown':
      return {
        title: 'Not known',
        children:
          'Tickwise doesn’t know everything that these two hold, so it can’t say how much is the same. The fund houses publish lists.',
      }
  }
}

function Companies({ pair, overlap }: { pair: [Fund, Fund]; overlap: CompanyOverlap }) {
  const { market } = pair[0].instrument
  const { data: stocks } = useSuspenseQuery(stocksQuery(market))
  const [showAll, setShowAll] = useState(false)
  const { atLeast, atMost, shared, only } = overlap
  const nameOf = (symbol: string) =>
    stocks.find((stock) => stock.symbol === symbol)?.name ?? parseSymbol(symbol).ticker
  const dates = [...new Set(pair.map(({ profile }) => profile.companies!.weightsFrom))]
  return (
    <>
      <div className="grid gap-2">
        <p className="text-xl font-semibold">
          {!isExact(overlap) && 'At least '}
          <span className="font-mono">{formatShare(atLeast)}</span> is the same
        </p>
        <Bar overlap={overlap} className="h-2.5" />
        <p className="max-w-prose text-secondary-foreground">
          {isExact(overlap)
            ? 'That part of the money in each fund is in the same companies.'
            : `That part of the money in each fund is in the same companies. It can be up to ${formatShare(atMost)}, the lighter part of the bar, as Tickwise doesn’t cover every company inside: ${coverage(pair[0], market)}, and ${coverage(pair[1], market)}.`}{' '}
          The more two funds share, the less a second one spreads your money.
        </p>
      </div>
      {shared.length > 0 && (
        <div className="grid justify-items-start gap-2">
          <table className="w-full">
            <caption className="pb-1 text-left text-xs text-muted-foreground">
              Covered companies in both, and their part of each fund
            </caption>
            <thead className="text-xs">
              <tr className="border-b [&_th]:py-1.5">
                <th scope="col" className="text-left font-medium text-muted-foreground">
                  Company
                </th>
                {pair.map((fund) => (
                  <th key={fund.instrument.symbol} scope="col" className="pl-3 text-right">
                    <span className="inline-flex items-center gap-1.5">
                      <LineKey slot={fund.slot} />
                      {tickerOf(fund)}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y">
              {shared.slice(0, showAll ? undefined : SHOWN).map(({ symbol, weights }) => (
                <tr key={symbol}>
                  <th scope="row" className="py-2 text-left font-medium">
                    {nameOf(symbol)}
                  </th>
                  {weights.map((weight, i) => (
                    <td key={i} className="pl-3 text-right font-mono">
                      {formatShare(weight)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          {shared.length > SHOWN && (
            <Button
              variant="outline"
              size="sm"
              aria-expanded={showAll}
              onClick={() => setShowAll(!showAll)}
            >
              {showAll ? 'Show fewer' : `Show all ${shared.length}`}
            </Button>
          )}
        </div>
      )}
      <ul className="grid gap-1 text-secondary-foreground">
        {pair.map((fund, i) => (
          <li key={fund.instrument.symbol}>
            <strong className="font-semibold text-foreground">Only in {tickerOf(fund)}:</strong>{' '}
            {onlyText(
              only[i]!.map(({ symbol, weight }) => `${nameOf(symbol)} (${formatShare(weight)})`),
            )}
          </li>
        ))}
      </ul>
      <p className="text-xs text-muted-foreground">
        Weights from the close on {dates.map((date) => formatDate(Date.parse(date))).join(' and ')}.
      </p>
    </>
  )
}

const coverage = (fund: Fund, market: Market) => {
  const { companyCount, companies } = fund.profile.companies!
  return `${formatExactCount(companies.length, market)} of ${formatExactCount(companyCount, market)} in ${tickerOf(fund)}`
}

/** The largest ones by name, and how many more there are. */
function onlyText(names: string[]) {
  if (names.length === 0) return 'none of the covered companies.'
  const more = names.length - NAMED
  return `${names.slice(0, NAMED).join(', ')}${more > 0 ? ` and ${more} more` : ''}.`
}
