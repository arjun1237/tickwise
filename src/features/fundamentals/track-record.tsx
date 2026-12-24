import { useState } from 'react'

import {
  direction,
  formatAmount,
  formatGrowth,
  formatPrice,
  formatRatio,
  formatShare,
} from '@/lib/format/numbers'
import { formatFinancialYear, formatMonth } from '@/lib/format/times'
import { explain } from '@/lib/glossary'
import type { FinancialYear } from '@/lib/schemas/fundamentals'
import type { Market } from '@/lib/schemas/market-data'
import { debtToEquity, growth, netMargin, returnOnEquity } from '@/lib/valuation/ratios'
import { HelpTip } from '@/ui-lib/common/help-tip'
import { Segmented } from '@/ui-lib/common/segmented'
import { cn } from '@/ui-lib/utils'

const spans = [
  { value: '5', label: '5 years' },
  { value: '10', label: '10 years' },
] as const

export const DEFAULT_YEARS = 5
/** Height of a table row, also used by the skeleton. */
export const ROW = '2.5rem'
/** Also used by the skeleton, so both get a sideways scrollbar on the same screens. */
export const TABLE_WIDTH = 'w-full min-w-4xl'

const cell = 'px-3.5 text-right font-mono whitespace-nowrap'
const heading = 'px-3.5 text-right font-medium whitespace-nowrap'

const colour = { up: 'text-up', down: 'text-down', flat: 'text-muted-foreground' }

function Growth({ ratio }: { ratio: number | null }) {
  return (
    <td className={cn(cell, ratio === null ? 'text-muted-foreground' : colour[direction(ratio)])}>
      {ratio === null ? '–' : formatGrowth(ratio)}
    </td>
  )
}

/** The company's yearly results, oldest first. */
export function TrackRecord({ years, market }: { years: FinancialYear[]; market: Market }) {
  const [span, setSpan] = useState<(typeof spans)[number]['value']>(`${DEFAULT_YEARS}`)
  const first = Math.max(0, years.length - Number(span))
  const endMonth = formatMonth(years.at(-1)!.endDate)

  return (
    <section aria-label="Track record" className="grid grid-cols-1 gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <h3 className="font-semibold text-secondary-foreground">
            Track record{' '}
            <span className="text-xs font-normal text-muted-foreground">
              Latest year ended {endMonth}
            </span>
          </h3>
          <HelpTip
            terms={explain(
              'financialYear',
              'revenue',
              'netProfit',
              'netMargin',
              'roe',
              'eps',
              'debtToEquity',
              ...(market === 'IN' ? (['crore'] as const) : []),
            )}
          />
        </div>
        <Segmented
          label="Years shown"
          tone="neutral"
          options={spans}
          value={span}
          onChange={setSpan}
        />
      </div>
      {/* Focusable, so the keyboard can scroll it sideways on narrow screens */}
      <div
        role="region"
        aria-label="Yearly results"
        tabIndex={0}
        className="overflow-x-auto rounded-xl border outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {/* Lines are on the cells: the sticky column would cover those of the rows */}
        <table className={cn(TABLE_WIDTH, 'border-separate border-spacing-0 text-sm')}>
          <thead className="bg-inset text-xs text-muted-foreground">
            <tr style={{ height: ROW }}>
              <th className="sticky left-0 bg-inset px-3.5 text-left font-medium">Year</th>
              <th className={heading}>Revenue</th>
              <th className={heading}>Revenue growth</th>
              <th className={heading}>Net profit</th>
              <th className={heading}>Net margin</th>
              <th className={heading}>ROE</th>
              <th className={heading}>EPS</th>
              <th className={heading}>EPS growth</th>
              <th className={heading}>Debt / Equity</th>
            </tr>
          </thead>
          <tbody className="[&_td]:border-t [&_th]:border-t">
            {years.slice(first).map((year, i) => {
              const previous = years[first + i - 1]
              const equityReturn = returnOnEquity(year)
              const debt = debtToEquity(year)
              return (
                <tr key={year.endDate} style={{ height: ROW }}>
                  <th scope="row" className="sticky left-0 bg-card px-3.5 text-left font-medium">
                    {formatFinancialYear(year.endDate)}
                  </th>
                  <td className={cell}>{formatAmount(year.revenue, market)}</td>
                  <Growth ratio={growth(year.revenue, previous?.revenue)} />
                  <td className={cell}>{formatAmount(year.netProfit, market)}</td>
                  <td className={cell}>{formatShare(netMargin(year))}</td>
                  <td className={cell}>
                    {equityReturn === null ? '–' : formatShare(equityReturn)}
                  </td>
                  <td className={cell}>{formatPrice(year.earningsPerShare, market)}</td>
                  <Growth ratio={growth(year.earningsPerShare, previous?.earningsPerShare)} />
                  <td className={cell}>{debt === null ? '–' : formatRatio(debt, 2)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}
