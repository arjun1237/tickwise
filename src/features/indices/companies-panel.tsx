import { Link } from '@tanstack/react-router'
import { useState, type ReactNode } from 'react'

import { useIndexMembers } from '@/data/queries/index-companies'
import { formatExactCount, formatLevelMove, formatPrice, formatShare } from '@/lib/format/numbers'
import { formatDate } from '@/lib/format/times'
import { explain } from '@/lib/glossary'
import { sortMembers, weightOf, type MemberSort } from '@/lib/market/index-moves'
import { dayChange } from '@/lib/market/overview'
import type { MarketIndex } from '@/lib/schemas/market-data'
import { Change } from '@/ui-lib/common/change'
import { HelpTip } from '@/ui-lib/common/help-tip'
import { SortHeading } from '@/ui-lib/common/sort-heading'
import { Skeleton } from '@/ui-lib/primitives/skeleton'
import { cn } from '@/ui-lib/utils'

import { IndexSection } from './section'

const LARGEST = 5
const rowHeight = 'h-12'
const cell = 'px-3 text-right whitespace-nowrap'
/** Stays in view while the other columns scroll sideways */
const nameCell =
  'sticky left-0 z-10 w-36 min-w-36 max-w-36 bg-card pl-4 pr-2 text-left sm:w-72 sm:min-w-72 sm:max-w-72'

/** The covered companies of an index: how much each counts, and how it is doing today. */
export const IndexCompaniesPanel = ({ index }: { index: MarketIndex }) => (
  <IndexSection
    index={index}
    title="Main companies"
    term="indexWeight"
    errorTitle="Couldn't load the companies"
    skeleton={<CompaniesSkeleton />}
    content={Companies}
  />
)

const CompaniesSkeleton = () => (
  <div className="grid gap-4 p-4">
    <Skeleton className="h-14" />
    <Skeleton className="h-96" />
  </div>
)

function Companies({ index }: { index: MarketIndex }) {
  const { market, name } = index
  const { members, companyCount, weightsFrom } = useIndexMembers(index)
  const [sorting, setSorting] = useState<{ key: MemberSort; isDescending: boolean }>({
    key: 'weight',
    isDescending: true,
  })
  const largest = members[0]?.weight ?? 1
  const covered = weightOf(members)

  const heading = (key: MemberSort, text: string, help?: ReactNode, className = cell) => (
    <SortHeading
      text={text}
      help={help}
      className={className}
      sorted={sorting.key === key ? (sorting.isDescending ? 'descending' : 'ascending') : 'none'}
      onSort={() =>
        setSorting({
          key,
          // Names start at A, figures at the largest
          isDescending: sorting.key === key ? !sorting.isDescending : key !== 'name',
        })
      }
    />
  )
  return (
    <>
      <div className="grid gap-2 p-4 text-sm text-secondary-foreground">
        <p>
          <strong className="font-semibold text-foreground">
            Tickwise covers {members.length} of the {formatExactCount(companyCount, market)}{' '}
            companies in the {name}. Together they make up {formatShare(covered)} of it.
          </strong>{' '}
          {members.length > LARGEST &&
            `The ${LARGEST} largest here alone make up ${formatShare(weightOf(members, LARGEST))}, so they can move the index even when most companies go the other way.`}
        </p>
        <div aria-hidden className="h-1.5 overflow-hidden rounded-full bg-border">
          <div className="h-full bg-primary" style={{ width: `${covered * 100}%` }} />
        </div>
      </div>
      {/* Relative, or hidden text for screen readers widens the page on phones */}
      <div className="relative overflow-x-auto border-t">
        <table aria-label={`Companies in the ${name}`} className="w-full text-sm">
          <thead className="text-xs text-muted-foreground">
            <tr className="h-10 border-b">
              {heading('name', 'Company', undefined, nameCell)}
              {heading('weight', 'Weight', <HelpTip terms={explain('indexWeight')} />)}
              {heading('today', 'Price and today')}
              {heading('points', 'Points', <HelpTip terms={explain('indexPoints')} />)}
            </tr>
          </thead>
          <tbody className="divide-y">
            {sortMembers(members, sorting.key, sorting.isDescending).map(
              ({ stock, quote, weight, points }) => (
                <tr key={stock.symbol} className={cn('group hover:bg-accent', rowHeight)}>
                  <th scope="row" className={cn(nameCell, 'font-medium group-hover:bg-accent')}>
                    <Link
                      to="/stocks/$symbol"
                      params={{ symbol: stock.symbol }}
                      className="grid grid-cols-1 outline-none hover:underline focus-visible:underline"
                    >
                      <span className="truncate">{stock.name}</span>
                      <span className="truncate text-xs font-normal text-muted-foreground">
                        {stock.sector}
                      </span>
                    </Link>
                  </th>
                  <td className={cell}>
                    <span className="font-mono">{formatShare(weight)}</span>
                    <span
                      aria-hidden
                      className="mt-1 ml-auto block h-1 w-16 rounded-full bg-border sm:w-32"
                    >
                      <span
                        className="block h-full rounded-full bg-primary"
                        style={{ width: `${(weight / largest) * 100}%` }}
                      />
                    </span>
                  </td>
                  <td className={cell}>
                    <span className="block font-mono">{formatPrice(quote.price, market)}</span>
                    <Change ratio={dayChange(quote)} className="text-xs" />
                  </td>
                  <td className={cn(cell, 'pr-4 font-mono')}>{formatLevelMove(points, market)}</td>
                </tr>
              ),
            )}
          </tbody>
        </table>
      </div>
      <p className="border-t px-4 py-2.5 text-xs text-muted-foreground">
        Weights from the close on {formatDate(Date.parse(weightsFrom))}.
      </p>
    </>
  )
}
