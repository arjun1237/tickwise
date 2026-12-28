import { Link } from '@tanstack/react-router'
import { useState, type ReactNode } from 'react'

import type { Watched } from '@/data/storage/watchlist'
import { direction, formatGrowth, formatValue } from '@/lib/format/numbers'
import { formatCandleTime } from '@/lib/format/times'
import { explain, type TermId } from '@/lib/glossary'
import {
  pageOf,
  typeWords,
  type CoveredInstrument,
  type CoveredType,
} from '@/lib/market/instruments'
import { parseSymbol } from '@/lib/market/symbols'
import type { Market } from '@/lib/schemas/market-data'
import { Sparkline } from '@/ui-lib/charts/sparkline'
import { Change } from '@/ui-lib/common/change'
import { HelpTip } from '@/ui-lib/common/help-tip'
import { SortHeading } from '@/ui-lib/common/sort-heading'
import { cn } from '@/ui-lib/utils'

import { headingHeight, rowHeight } from './layout'
import { Reason } from './reason'
import type { WatchedRow, ZonePlace } from './use-watched'
import { WatchButton } from './watch-button'

/** Buttons for a row, from other features */
export type RowAction = (instrument: CoveredInstrument) => ReactNode

type SortKey = 'name' | 'today' | 'added' | 'year'

const sortValue: Record<SortKey, (row: WatchedRow) => number | string> = {
  name: ({ instrument }) => instrument.name,
  today: ({ today }) => today,
  added: ({ added }) => added?.change ?? -Infinity,
  year: ({ year }) => year.position,
}

interface Sorting {
  key: SortKey
  isDescending: boolean
}

function sortRows(rows: WatchedRow[], { key, isDescending }: Sorting) {
  const read = sortValue[key]
  const way = isDescending ? -1 : 1
  return rows.toSorted((a, b) => {
    const [one, other] = [read(a), read(b)]
    return way * (one < other ? -1 : one > other ? 1 : 0)
  })
}

const colour = { up: 'text-up', down: 'text-down', flat: 'text-muted-foreground' }
/** A quarter of a year */
const SPARK_DAYS = 63

const zones: Record<ZonePlace, { text: string; className: string }> = {
  inside: { text: 'In the zone', className: 'border-primary text-primary' },
  above: { text: 'Above the zone', className: 'text-secondary-foreground' },
  below: { text: 'Below the zone', className: 'text-secondary-foreground' },
  stopped: { text: 'Below its stop-loss', className: 'text-secondary-foreground' },
  none: { text: 'No zone', className: 'border-transparent text-muted-foreground' },
}

/** Lines the columns of the indices up with the tables above, which have a buy zone and a thesis. */
const indexSpace = 'lg:pl-[calc(6.25rem+var(--spacing)*20)]'

const cell = 'px-1.5 text-right whitespace-nowrap sm:px-4'

/** What is watched of one type in one market. Click a heading to sort. */
export function WatchedTable({
  market,
  type,
  rows,
  action,
  onRemoved,
}: {
  market: Market
  type: CoveredType
  rows: WatchedRow[]
  action: RowAction
  onRemoved: (saved: Watched, name: string) => void
}) {
  /** Null for the order they were added in */
  const [sorting, setSorting] = useState<Sorting | null>(null)
  const sorted = sorting ? sortRows(rows, sorting) : rows
  /** First the most useful way round, then the other, then back to the order they were added. */
  const sortBy = (key: SortKey) => {
    const startsDescending = key !== 'name'
    if (sorting?.key !== key) return setSorting({ key, isDescending: startsDescending })
    setSorting(
      sorting.isDescending === startsDescending ? { key, isDescending: !startsDescending } : null,
    )
  }
  const heading = (key: SortKey, text: string, term?: TermId, className?: string) => (
    <SortHeading
      text={text}
      help={term && <HelpTip terms={explain(term)} className="max-sm:hidden" />}
      className={cn(cell, key === 'name' && 'pl-4 text-left', className)}
      sorted={sorting?.key === key ? (sorting.isDescending ? 'descending' : 'ascending') : 'none'}
      onSort={() => sortBy(key)}
    />
  )

  return (
    <table aria-label={typeWords[type].many} className="w-full text-sm">
      <thead className="text-xs text-muted-foreground">
        <tr className={cn('border-b', headingHeight)}>
          {heading('name', typeWords[type].one)}
          {heading('today', 'Today')}
          {heading('added', 'Since added', 'sinceAdded')}
          <th scope="col" className={cn(cell, 'hidden font-medium lg:table-cell')}>
            3 months
          </th>
          {heading('year', '52 weeks', 'yearRange', 'hidden md:table-cell')}
          {type !== 'index' && (
            <th scope="col" className={cn(cell, 'hidden font-medium lg:table-cell')}>
              <span className="inline-flex items-center gap-1">
                Buy zone, Month
                <HelpTip terms={explain('buyZone', 'horizon')} />
              </span>
            </th>
          )}
          <th scope="col" className={cn('w-10', type === 'index' && indexSpace)}>
            <span className="sr-only">Actions</span>
          </th>
        </tr>
      </thead>
      <tbody className="divide-y">
        {sorted.map((row) => (
          <Row
            key={row.instrument.symbol}
            row={row}
            market={market}
            action={action}
            onRemoved={(saved) => onRemoved(saved, row.instrument.name)}
          />
        ))}
      </tbody>
    </table>
  )
}

function Row({
  row: { instrument, saved, quote, today, added, candles, year, zone },
  market,
  action,
  onRemoved,
}: {
  row: WatchedRow
  market: Market
  action: RowAction
  onRemoved: (saved: Watched) => void
}) {
  const closes = candles.slice(-SPARK_DAYS).map(({ close }) => close)
  const quarter = closes.at(-1)! / closes[0]! - 1
  const { text, className } = zones[zone]
  const { ticker } = parseSymbol(instrument.symbol)
  const format = (value: number) => formatValue(value, market, instrument.type)
  return (
    // On phones the reason and the buttons have a line of their own, across the row
    <tr className={cn('group relative hover:bg-accent max-sm:[&>*]:pb-7', rowHeight)}>
      <th scope="row" className="w-full max-w-0 pr-2 pl-4 text-left font-medium">
        <div className="grid grid-cols-1 gap-0.5">
          <Link
            {...pageOf(instrument)}
            className="grid grid-cols-1 outline-none hover:underline focus-visible:underline"
          >
            <span className="truncate">{instrument.name}</span>
            <span className="truncate text-xs font-normal text-muted-foreground">
              {/* Funds of one house start alike, so on phones the ticker has to fit */}
              {instrument.type === 'etf' && <span className="sm:hidden">{ticker}</span>}
              <span className={cn(instrument.type === 'etf' && 'max-sm:hidden')}>
                {instrument.symbol}
              </span>
            </span>
          </Link>
          <div className="grid grid-cols-1 max-sm:absolute max-sm:right-20 max-sm:bottom-1.5 max-sm:left-4">
            <Reason instrument={instrument} note={saved.note} />
          </div>
        </div>
      </th>
      <td className={cell}>
        <span className="block font-mono max-sm:text-xs">{format(quote.price)}</span>
        <Change ratio={today} className="text-xs" />
      </td>
      <td className={cell}>
        {added === null ? (
          <span className="text-muted-foreground">Not known</span>
        ) : (
          <>
            <span
              className={cn(
                'block font-mono',
                colour[direction(Math.round(added.change * 1000) / 1000)],
              )}
            >
              {formatGrowth(added.change)}
            </span>
            <span className="block text-xs text-muted-foreground">
              <span className="hidden sm:inline">from </span>
              <span className="font-mono">{format(added.price)}</span>
            </span>
          </>
        )}
        <span className="hidden text-2xs text-muted-foreground sm:block">
          {formatCandleTime(saved.addedAt, '1D', market)}
        </span>
      </td>
      <td className={cn(cell, 'hidden lg:table-cell')}>
        <Sparkline
          values={closes}
          label={`${formatGrowth(quarter)} over 3 months`}
          className={cn('ml-auto', colour[direction(quarter)])}
        />
      </td>
      <td className={cn(cell, 'hidden md:table-cell')}>
        <div className="ml-auto grid w-36 gap-1.5">
          <div aria-hidden className="relative h-1 rounded-full bg-border">
            <span
              className="absolute -top-1 h-3 w-[3px] -translate-x-1/2 rounded-full bg-foreground"
              style={{ left: `${year.position * 100}%` }}
            />
          </div>
          <p className="flex justify-between gap-2 font-mono text-2xs text-muted-foreground">
            <span>
              <span className="sr-only">Low </span>
              {format(year.low)}
            </span>
            <span>
              <span className="sr-only">High </span>
              {format(year.high)}
            </span>
          </p>
        </div>
      </td>
      {instrument.type !== 'index' && (
        <td className={cn(cell, 'hidden lg:table-cell')}>
          <span className={cn('inline-block rounded-full border px-2 py-0.5 text-xs', className)}>
            {text}
          </span>
        </td>
      )}
      <td className={cn('pr-2', instrument.type === 'index' && indexSpace)}>
        <div className="flex justify-end">
          <div className="flex max-sm:absolute max-sm:right-2 max-sm:bottom-0.5">
            {action(instrument)}
          </div>
          <WatchButton instrument={instrument} onRemoved={onRemoved} />
        </div>
      </td>
    </tr>
  )
}
