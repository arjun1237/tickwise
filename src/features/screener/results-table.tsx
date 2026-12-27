import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'

import { direction, formatPrice } from '@/lib/format/numbers'
import { explain } from '@/lib/glossary'
import type { Market, Stock } from '@/lib/schemas/market-data'
import type { Filter, FilterKind, Measured, SortKey } from '@/lib/screener/filters'
import { filterNames, formatValue } from '@/lib/screener/words'
import { Change } from '@/ui-lib/common/change'
import { HelpTip } from '@/ui-lib/common/help-tip'
import { SortHeading } from '@/ui-lib/common/sort-heading'
import { cn } from '@/ui-lib/utils'

import { headingHeight, rowHeight } from './layout'
import { filterWords } from './wording'

export interface Sorting {
  key: SortKey
  isDescending: boolean
}

const cell = 'px-3 text-right whitespace-nowrap'
/** Stays in view while the other columns scroll sideways */
const nameCell =
  'sticky left-0 z-10 w-40 min-w-40 max-w-40 bg-card pl-4 pr-2 text-left sm:w-60 sm:min-w-60 sm:max-w-60'
const colour = { up: 'text-up', down: 'text-down', flat: 'text-muted-foreground' }
const isMove = (kind: FilterKind) => kind === 'month' || kind === 'year'

/** The matching stocks, with a column for each filter. A market has too few to need virtual rows. */
export function ResultsTable({
  market,
  filters,
  rows,
  joined,
  sorting,
  action,
  onSort,
}: {
  market: Market
  filters: Filter[]
  rows: Measured[]
  /** Symbols that weren't there at the last look */
  joined: string[]
  sorting: Sorting
  action?: (stock: Stock) => ReactNode
  onSort: (key: SortKey) => void
}) {
  // The price column has today's move already
  const kinds = [
    ...filters.map(({ kind }) => kind).filter((kind) => kind !== 'today' && kind !== 'marketCap'),
    'marketCap' as const,
  ]
  const heading = (key: SortKey, text: string, help?: ReactNode, className = cell) => (
    <SortHeading
      key={key}
      text={text}
      help={help}
      className={className}
      sorted={sorting.key === key ? (sorting.isDescending ? 'descending' : 'ascending') : 'none'}
      onSort={() => onSort(key)}
    />
  )
  return (
    // Relative, or hidden text for screen readers widens the page on phones
    <div className="relative overflow-x-auto">
      <table aria-label="Matching stocks" className="w-full text-sm">
        <thead className="text-xs text-muted-foreground">
          <tr className={cn('border-b', headingHeight)}>
            {heading('name', 'Stock', undefined, nameCell)}
            {heading('today', 'Price and today')}
            {kinds.map((kind) => {
              const { terms } = filterWords[kind]
              return heading(
                kind,
                filterNames[kind],
                terms.length > 0 && <HelpTip terms={explain(...terms)} />,
              )
            })}
            {action && (
              <th scope="col" className="w-10">
                <span className="sr-only">Actions</span>
              </th>
            )}
          </tr>
        </thead>
        <tbody className="divide-y">
          {rows.map(({ stock, price, values }) => (
            <tr key={stock.symbol} className={cn('group hover:bg-accent', rowHeight)}>
              <th scope="row" className={cn(nameCell, 'font-medium group-hover:bg-accent')}>
                <Link
                  to="/stocks/$symbol"
                  params={{ symbol: stock.symbol }}
                  className="grid grid-cols-1 outline-none hover:underline focus-visible:underline"
                >
                  <span className="truncate">{stock.name}</span>
                  <span className="truncate text-xs font-normal text-muted-foreground">
                    {joined.includes(stock.symbol) && (
                      <strong className="font-semibold text-primary">Joined · </strong>
                    )}
                    {stock.sector}
                  </span>
                </Link>
              </th>
              <td className={cell}>
                <span className="block font-mono">{formatPrice(price, market)}</span>
                <Change ratio={values.today ?? 0} className="text-xs" />
              </td>
              {kinds.map((kind) => {
                const value = values[kind]
                return (
                  <td key={kind} className={cell}>
                    {value === null ? (
                      <span className="text-muted-foreground">Not known</span>
                    ) : (
                      <span
                        className={cn(
                          'font-mono',
                          isMove(kind) && colour[direction(Math.round(value * 1000) / 1000)],
                        )}
                      >
                        {formatValue(kind, value, market)}
                      </span>
                    )}
                  </td>
                )
              })}
              {action && (
                <td className="pr-2">
                  <div className="flex justify-end">{action(stock)}</div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
