import { Link } from '@tanstack/react-router'
import { useState, type ReactNode } from 'react'

import type { SavedScreen } from '@/data/storage/db'
import { markScreenSeen } from '@/data/storage/screens'
import { formatCandleTime } from '@/lib/format/times'
import { explain } from '@/lib/glossary'
import { comparedTypes, formatSelection, MOST_COMPARED } from '@/lib/market/comparison'
import { pageOf } from '@/lib/market/instruments'
import type { Market } from '@/lib/schemas/market-data'
import {
  changesSince,
  filterRules,
  mainKinds,
  sortMeasured,
  tightest,
  type Measured,
  type Screen,
  type ScreenedInstrument,
  type ScreenedType,
  type ScreenResult,
  type SortKey,
} from '@/lib/screener/filters'
import { describeLimits, filterNames, formatValue } from '@/lib/screener/words'
import { HelpTip } from '@/ui-lib/common/help-tip'
import { Panel } from '@/ui-lib/common/panel'
import { Button } from '@/ui-lib/primitives/button'

import { ResultsTable, type Sorting } from './results-table'
import { groupTexts, nounOf } from './wording'

/** With this many matches or fewer, it helps to know what holds the others back. */
const few = { stock: 3, etf: 1, trust: 1 }
const NEAR_MISSES = 4

interface ResultsProps {
  market: Market
  screen: Screen
  /** Everything of this type in the market */
  all: Measured[]
  result: ScreenResult
  /** The saved screen that is shown, if any */
  open: SavedScreen | undefined
  /** A control for each row */
  action?: (instrument: ScreenedInstrument) => ReactNode
  onChange: (screen: Screen) => void
}

/** What matches, what changed since the last look, and who only just missed. */
export function Results({ market, screen, all, result, open, action, onChange }: ResultsProps) {
  const { type, filters } = screen
  const noun = nounOf(type, market)
  const main = mainKinds[type]
  const first: Sorting = { key: main[0], isDescending: startsDescending(main[0]) }
  const [chosen, setSorting] = useState(first)
  // Its column can be gone, along with the filter
  const isShown = ['name', ...main, 'today', ...filters.map(({ kind }) => kind)].includes(
    chosen.key,
  )
  const sorting: Sorting = isShown ? chosen : first
  const sorted = sortMeasured(result.matches, sorting.key, sorting.isDescending)
  const symbols = sorted.map(({ instrument }) => instrument.symbol)
  const { joined, left } = open
    ? changesSince(open.seen.symbols, symbols)
    : { joined: [], left: [] }
  const count = sorted.length

  const sortBy = (key: SortKey) =>
    setSorting({
      key,
      isDescending: sorting.key === key ? !sorting.isDescending : startsDescending(key),
    })

  return (
    <Panel
      title="Results"
      help={count > 1 && isComparable(type) && <CompareLink symbols={symbols} />}
      note={`Prices are live, so ${noun}s can join or leave.`}
    >
      <p role="status" className="border-b px-4 py-2.5 text-sm">
        <strong className="font-semibold">
          {count} of {all.length}
        </strong>{' '}
        {market === 'IN' ? 'Indian' : 'US'} {noun}s {count === 1 ? 'matches' : 'match'}
      </p>
      {open && joined.length + left.length > 0 && (
        <Changes {...{ open, joined, left, all, symbols }} />
      )}
      {count <= few[type] && <Loosen {...{ market, screen, result, onChange }} />}
      {count > 0 && (
        <ResultsTable
          {...{ type, market, filters, sorting, action }}
          rows={sorted}
          joined={joined}
          onSort={sortBy}
        />
      )}
      {result.nearMisses.length > 0 && (
        <div className="grid gap-1.5 border-t px-4 py-3 text-sm">
          <div className="flex items-center gap-1.5">
            <h3 className="font-semibold">Just missed</h3>
            <HelpTip terms={explain('justMissed')} />
          </div>
          <ul className="grid gap-1 text-xs text-secondary-foreground">
            {result.nearMisses
              .slice(0, NEAR_MISSES)
              .map(({ measured: { instrument }, filter, value }) => (
                <li key={instrument.symbol}>
                  <PageLink instrument={instrument} />: {filterNames[filter.kind]} is{' '}
                  <span className="font-mono">{formatValue(filter.kind, value, market)}</span>. Your
                  filter: {describeLimits(filter, market)}.
                </li>
              ))}
          </ul>
        </div>
      )}
      <p className="border-t px-4 py-2.5 text-xs text-muted-foreground">
        A match means that the figures fit your filters today. It isn&apos;t a tip to buy.
      </p>
    </Panel>
  )
}

/** Lower is what people look for first where the usual limit is a highest one. */
const startsDescending = (key: SortKey) =>
  key !== 'name' && filterRules[key].start.max === undefined

const isComparable = (type: ScreenedType) => comparedTypes.some((compared) => compared === type)

function CompareLink({ symbols }: { symbols: string[] }) {
  return (
    <Link
      to="/compare"
      search={{ stocks: formatSelection(symbols.slice(0, MOST_COMPARED)) }}
      className="ml-2 rounded-sm text-xs text-primary underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {symbols.length > MOST_COMPARED ? `Compare the first ${MOST_COMPARED}` : 'Compare these'}
    </Link>
  )
}

const PageLink = ({ instrument }: { instrument: ScreenedInstrument }) => (
  <Link
    {...pageOf(instrument)}
    className="rounded-sm font-medium text-foreground outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
  >
    {instrument.name}
  </Link>
)

function Changes({
  open,
  joined,
  left,
  all,
  symbols,
}: {
  open: SavedScreen
  joined: string[]
  left: string[]
  all: Measured[]
  symbols: string[]
}) {
  const [hasFailed, setFailed] = useState(false)
  const nameOf = (symbol: string) =>
    all.find(({ instrument }) => instrument.symbol === symbol)?.instrument.name ?? symbol
  return (
    <div
      role="group"
      aria-label="Changes"
      className="flex flex-wrap items-center justify-between gap-2 border-b bg-inset px-4 py-2.5 text-sm"
    >
      <div className="grid gap-0.5">
        <p className="text-xs text-muted-foreground">
          Since {formatCandleTime(open.seen.at, '1D', open.market)}
        </p>
        {joined.length > 0 && <p>Joined: {joined.map(nameOf).join(', ')}</p>}
        {left.length > 0 && <p>Left: {left.map(nameOf).join(', ')}</p>}
        {hasFailed && (
          <p role="alert" className="text-xs text-destructive">
            Couldn&apos;t save. Try again.
          </p>
        )}
      </div>
      <Button
        variant="outline"
        size="sm"
        onClick={() =>
          void markScreenSeen(open, symbols).then(
            () => setFailed(false),
            () => setFailed(true),
          )
        }
      >
        Mark as seen
      </Button>
    </div>
  )
}

/** Says which filter to loosen when hardly anything is left. */
function Loosen({
  market,
  screen,
  result,
  onChange,
}: {
  market: Market
  screen: Screen
  result: ScreenResult
  onChange: (screen: Screen) => void
}) {
  const { groups, filters } = screen
  const noun = nounOf(screen.type, market)
  const groupsName = groupTexts[screen.type].groups
  const found = result.matches.length
  const most = tightest(result)
  // The sectors, or kinds, count as a filter too
  const isGroups = groups.length > 0 && result.withoutGroups > (most?.without ?? found)
  const kind = most && filters[most.index]!.kind
  const name = isGroups ? `the choice of ${groupsName}` : kind && filterNames[kind]
  const without = isGroups ? result.withoutGroups : most?.without
  return (
    <div className="grid justify-items-start gap-2 border-b px-4 py-3 text-sm">
      {found === 0 && (
        <p>No {noun} passes all your filters. That is common with several strict limits.</p>
      )}
      {name ? (
        <>
          <p className="text-secondary-foreground">
            What holds back the most is <strong className="font-semibold">{name}</strong>. Without
            it, {without} would match instead of {found}.
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              onChange(
                isGroups
                  ? { ...screen, groups: [] }
                  : { ...screen, filters: filters.filter((filter) => filter.kind !== kind) },
              )
            }
          >
            {isGroups ? `Look in all ${groupsName}` : 'Remove this filter'}
          </Button>
        </>
      ) : (
        found === 0 && (
          <p className="text-secondary-foreground">
            Removing a single filter isn&apos;t enough. Try easier limits: the marks below each
            filter show where the {noun}s of this market are.
          </p>
        )
      )}
    </div>
  )
}
