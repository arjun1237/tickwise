import { Link } from '@tanstack/react-router'
import { useState, type ReactNode } from 'react'

import type { SavedScreen } from '@/data/storage/db'
import { markScreenSeen } from '@/data/storage/screens'
import { formatCandleTime } from '@/lib/format/times'
import { explain } from '@/lib/glossary'
import { formatSelection, MOST_COMPARED } from '@/lib/market/comparison'
import type { Market, Stock } from '@/lib/schemas/market-data'
import {
  changesSince,
  filterRules,
  sortStocks,
  tightest,
  type Measured,
  type Screen,
  type ScreenResult,
  type SortKey,
} from '@/lib/screener/filters'
import { describeLimits, filterNames, formatValue } from '@/lib/screener/words'
import { HelpTip } from '@/ui-lib/common/help-tip'
import { Panel } from '@/ui-lib/common/panel'
import { Button } from '@/ui-lib/primitives/button'

import { ResultsTable, type Sorting } from './results-table'

/** With this many matches or fewer, it helps to know what holds the others back. */
const FEW = 3
const NEAR_MISSES = 4

interface ResultsProps {
  market: Market
  screen: Screen
  stocks: Measured[]
  result: ScreenResult
  /** The saved screen that is shown, if any */
  open: SavedScreen | undefined
  /** A control for each row */
  action?: (stock: Stock) => ReactNode
  onChange: (screen: Screen) => void
}

/** The stocks that match, what changed since the last look, and who only just missed. */
export function Results({ market, screen, stocks, result, open, action, onChange }: ResultsProps) {
  const [chosen, setSorting] = useState<Sorting>({ key: 'marketCap', isDescending: true })
  const { filters } = screen
  // Its column can be gone, along with the filter
  const isShown = ['name', 'marketCap', 'today', ...filters.map(({ kind }) => kind)].includes(
    chosen.key,
  )
  const sorting: Sorting = isShown ? chosen : { key: 'marketCap', isDescending: true }
  const sorted = sortStocks(result.matches, sorting.key, sorting.isDescending)
  const symbols = sorted.map(({ stock }) => stock.symbol)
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
      help={count > 1 && <CompareLink symbols={symbols} />}
      note="Prices are live, so stocks can join or leave."
    >
      <p role="status" className="border-b px-4 py-2.5 text-sm">
        <strong className="font-semibold">
          {count} of {stocks.length}
        </strong>{' '}
        {market === 'IN' ? 'Indian' : 'US'} stocks {count === 1 ? 'matches' : 'match'}
      </p>
      {open && joined.length + left.length > 0 && (
        <Changes {...{ open, joined, left, stocks, symbols }} />
      )}
      {count <= FEW && <Loosen {...{ screen, result, onChange }} />}
      {count > 0 && (
        <ResultsTable
          {...{ market, filters, sorting, action }}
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
              .map(({ measured: { stock }, filter, value }) => (
                <li key={stock.symbol}>
                  <StockLink stock={stock} />: {filterNames[filter.kind]} is{' '}
                  <span className="font-mono">{formatValue(filter.kind, value, market)}</span>, and
                  you asked for {describeLimits(filter, market)}.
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

const StockLink = ({ stock }: { stock: Stock }) => (
  <Link
    to="/stocks/$symbol"
    params={{ symbol: stock.symbol }}
    className="rounded-sm font-medium text-foreground outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
  >
    {stock.name}
  </Link>
)

function Changes({
  open,
  joined,
  left,
  stocks,
  symbols,
}: {
  open: SavedScreen
  joined: string[]
  left: string[]
  stocks: Measured[]
  symbols: string[]
}) {
  const [hasFailed, setFailed] = useState(false)
  const nameOf = (symbol: string) =>
    stocks.find(({ stock }) => stock.symbol === symbol)?.stock.name ?? symbol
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

/** Says which filter to loosen when hardly any stock is left. */
function Loosen({
  screen,
  result,
  onChange,
}: {
  screen: Screen
  result: ScreenResult
  onChange: (screen: Screen) => void
}) {
  const { sectors, filters } = screen
  const found = result.matches.length
  const most = tightest(result)
  // The sectors count as a filter too
  const isSectors = sectors.length > 0 && result.withoutSectors > (most?.without ?? found)
  const kind = most && filters[most.index]!.kind
  const name = isSectors ? 'the choice of sectors' : kind && filterNames[kind]
  const without = isSectors ? result.withoutSectors : most?.without
  return (
    <div className="grid justify-items-start gap-2 border-b px-4 py-3 text-sm">
      {found === 0 && (
        <p>No stock passes all your filters. That is common with several strict limits.</p>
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
                isSectors
                  ? { sectors: [], filters }
                  : { sectors, filters: filters.filter((filter) => filter.kind !== kind) },
              )
            }
          >
            {isSectors ? 'Look in all sectors' : 'Remove this filter'}
          </Button>
        </>
      ) : (
        found === 0 && (
          <p className="text-secondary-foreground">
            Removing a single filter isn&apos;t enough. Try easier limits: the marks below each
            filter show where the stocks of this market are.
          </p>
        )
      )}
    </div>
  )
}
