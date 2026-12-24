import { ChevronDownIcon, ChevronUpIcon } from 'lucide-react'
import { useState } from 'react'

import { useMarketYear } from '@/data/queries/year'
import { direction, formatGrowth, formatPercent } from '@/lib/format/numbers'
import { explain } from '@/lib/glossary'
import { describeTrend, groupChanges, type Changes, type StockYear } from '@/lib/market/past-year'
import type { Market } from '@/lib/schemas/market-data'
import { HelpTip } from '@/ui-lib/common/help-tip'
import { Panel } from '@/ui-lib/common/panel'
import { SectionBoundary } from '@/ui-lib/common/section-boundary'
import { Skeleton } from '@/ui-lib/primitives/skeleton'
import { cn } from '@/ui-lib/utils'

type Column = keyof Changes

const columns: { key: Column; title: string }[] = [
  { key: 'today', title: 'Today' },
  { key: 'week', title: 'Week' },
  { key: 'month', title: 'Month' },
  { key: 'year', title: 'Year' },
]
const colour = { up: 'text-up', down: 'text-down', flat: 'text-muted-foreground' }
const cell = 'px-1 text-right last:pr-4 whitespace-nowrap sm:px-4'
const rowHeight = 'h-14'
/** Every sector the contract knows, except one that neither market has a company in */
const SKELETON_ROWS = 10

/** How each sector did over a day, a week, a month and a year. */
export function SectorPeriods({ market, className }: { market: Market; className?: string }) {
  return (
    <Panel
      title="How sectors have done"
      note="Price changes. Bigger companies count for more."
      help={<HelpTip terms={explain('sectorPeriods', 'sector')} />}
      className={className}
    >
      <SectionBoundary
        errorTitle="Couldn't load the past year"
        skeleton={<PeriodsSkeleton />}
        resetKey={market}
      >
        <PeriodsTable market={market} />
      </SectionBoundary>
    </Panel>
  )
}

function PeriodsTable({ market }: { market: Market }) {
  const [sorting, setSorting] = useState<{ key: Column; isDescending: boolean }>({
    key: 'month',
    isDescending: true,
  })
  const { year, rows } = useMarketYear(market)
  const sectors = [...new Set(rows.map(({ stock }) => stock.sector))].map((sector) => {
    const members = rows.filter(({ stock }) => stock.sector === sector)
    return { sector, members, changes: groupChanges(members, year) }
  })
  const { key: sortKey, isDescending } = sorting
  const sorted = sectors.toSorted((a, b) => {
    const difference = (a.changes[sortKey] ?? 0) - (b.changes[sortKey] ?? 0)
    return isDescending ? -difference : difference
  })
  const Icon = isDescending ? ChevronDownIcon : ChevronUpIcon

  return (
    <table className="w-full flex-1 text-sm">
      <thead className="text-xs text-muted-foreground">
        <tr className="h-9 border-b">
          <th scope="col" className="pl-4 text-left font-medium">
            Sector
          </th>
          {columns.map(({ key, title }) => {
            const isSorted = key === sortKey
            return (
              <th
                key={key}
                scope="col"
                aria-sort={isSorted ? (isDescending ? 'descending' : 'ascending') : 'none'}
                className={cn(cell, 'font-medium')}
              >
                <button
                  type="button"
                  title="Sort"
                  onClick={() => setSorting({ key, isDescending: !isSorted || !isDescending })}
                  className="inline-flex items-center gap-0.5 rounded-sm outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {title}
                  {isSorted && <Icon aria-hidden className="size-3.5 text-primary" />}
                </button>
              </th>
            )
          })}
        </tr>
      </thead>
      <tbody className="divide-y">
        {/* What to measure the sectors against, so it stays on top */}
        <Row
          name={`All ${rows.length} stocks`}
          changes={groupChanges(rows, year)}
          className="bg-inset"
        />
        {sorted.map(({ sector, members, changes }) => (
          <Row key={sector} name={sector} members={members} changes={changes} />
        ))}
      </tbody>
    </table>
  )
}

function Row({
  name,
  members,
  changes,
  className,
}: {
  name: string
  members?: StockYear[]
  changes: Changes
  className?: string
}) {
  // One company isn't a sector, so say whose figures these are
  const only = members?.length === 1 ? members[0]!.stock.name : null
  const trend = describeTrend(changes)
  return (
    <tr className={cn(rowHeight, className)}>
      <th scope="row" className="w-full max-w-0 py-1.5 pl-4 text-left font-medium max-sm:text-xs">
        <span className="block sm:truncate">{name}</span>
        <span className="hidden truncate text-xs font-normal text-muted-foreground sm:block">
          {only ? `Only ${only}. ${trend ?? ''}` : trend}
        </span>
        {only && (
          <span className="block truncate text-xs font-normal text-muted-foreground sm:hidden">
            Only {only}
          </span>
        )}
      </th>
      {columns.map(({ key }) => (
        <td key={key} className={cell}>
          <Figure change={changes[key]} isToday={key === 'today'} />
        </td>
      ))}
    </tr>
  )
}

function Figure({ change, isToday }: { change: number | null; isToday: boolean }) {
  if (change === null) return <span className="text-muted-foreground">–</span>
  // The colour follows the rounded figure, so +0.0% is grey
  const shown = isToday ? change : Math.round(change * 1000) / 1000
  return (
    <span className={cn('font-mono max-sm:text-xs', colour[direction(shown)])}>
      {isToday ? formatPercent(change) : formatGrowth(change)}
    </span>
  )
}

function PeriodsSkeleton() {
  return (
    <div className="flex flex-1 flex-col divide-y">
      <div className="h-9" />
      {Array.from({ length: SKELETON_ROWS + 1 }, (_, i) => (
        <div
          key={i}
          className={cn('flex flex-1 items-center justify-between gap-8 px-4', rowHeight)}
        >
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-5 w-1/2" />
        </div>
      ))}
    </div>
  )
}
