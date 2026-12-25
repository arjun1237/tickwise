import { useDividends } from '@/data/queries/dividends'
import { formatPrice, formatRoughShare } from '@/lib/format/numbers'
import { formatDate, formatFinancialYear } from '@/lib/format/times'
import { explain } from '@/lib/glossary'
import type { FinancialYear } from '@/lib/schemas/fundamentals'
import type { Market, Stock } from '@/lib/schemas/market-data'
import {
  dividendChange,
  dividendRecord,
  payoutRatio,
  type DividendChange,
} from '@/lib/valuation/dividends'
import { usePreferences } from '@/stores/preferences'
import { HelpTip } from '@/ui-lib/common/help-tip'
import { SectionBoundary } from '@/ui-lib/common/section-boundary'
import { Skeleton } from '@/ui-lib/primitives/skeleton'
import { cn } from '@/ui-lib/utils'

import { CHART_HEIGHT, dividendLayout, PAYMENTS_HEIGHT } from './dividend-layout'

const YEARS = 10
/** More than this don't fit on a phone. */
const YEARS_ON_PHONE = 5
const PAYMENTS = 4

const marks: Record<DividendChange, string> = {
  started: '▲',
  raised: '▲',
  held: '',
  cut: '▼',
  stopped: '▼',
  none: '',
}
const words: Record<DividendChange, string> = {
  started: ', the first one',
  raised: ', raised',
  held: ', unchanged',
  cut: ', cut',
  stopped: ', stopped',
  none: '',
}

/** What the company paid per share each year, and its latest payments. */
export function DividendSection({ stock, years }: { stock: Stock; years: FinancialYear[] }) {
  const { symbol, market } = stock
  const level = usePreferences((state) => state.level)
  const shown = years.slice(-YEARS)
  const hasPaid = shown.some(({ dividendPerShare }) => dividendPerShare > 0)

  return (
    <section aria-label="Dividends" className="grid grid-cols-1 gap-3">
      <div className="flex items-center gap-1.5">
        <h3 className="font-semibold text-secondary-foreground">
          Dividends{' '}
          <span className="text-xs font-normal text-muted-foreground">
            Per share, by financial year
          </span>
        </h3>
        <HelpTip terms={explain('dividend', 'payout', 'exDate')} />
      </div>
      {hasPaid ? (
        <>
          <div className={dividendLayout}>
            <YearBars years={years} market={market} />
            <SectionBoundary
              errorTitle="Couldn't load the payments"
              skeleton={<Skeleton style={{ height: `${PAYMENTS_HEIGHT}rem` }} />}
              resetKey={symbol}
            >
              <Payments stock={stock} />
            </SectionBoundary>
          </div>
          <p className="text-xs text-secondary-foreground">
            {describe(shown)}
            {level === 'beginner' &&
              ' It is easier to keep up when the company pays out only part of its profit. No company has to pay one.'}
          </p>
        </>
      ) : (
        <p className="text-sm text-secondary-foreground">
          It paid no dividend from {formatFinancialYear(shown[0]!.endDate)} to{' '}
          {formatFinancialYear(shown.at(-1)!.endDate)}. Many companies keep their profit instead,
          for example to grow or to repay debt.
        </p>
      )}
    </section>
  )
}

function describe(years: FinancialYear[]) {
  const { compared, raised, lowered } = dividendRecord(years)
  if (compared === 0) return 'There is no earlier year to compare with yet.'
  const fell = lowered === 0 ? 'was never cut' : `was cut in ${lowered}`
  return `Compared with the year before, the dividend rose in ${raised} of the last ${compared} years and ${fell}.`
}

function YearBars({ years, market }: { years: FinancialYear[]; market: Market }) {
  const first = Math.max(0, years.length - YEARS)
  const shown = years.slice(first)
  const highest = Math.max(...shown.map(({ dividendPerShare }) => dividendPerShare))
  return (
    <div className="grid grid-cols-1 rounded-xl border bg-inset px-2 py-3 sm:px-3">
      <ol className="flex gap-1" style={{ height: `${CHART_HEIGHT}rem` }}>
        {shown.map((year, i) => {
          const previous = years[first + i - 1]
          const change = previous ? dividendChange(year, previous) : 'none'
          const payout = payoutRatio(year)
          return (
            <li
              key={year.endDate}
              className={cn(
                'flex min-w-0 flex-1 flex-col items-center text-xs',
                i < shown.length - YEARS_ON_PHONE && 'max-sm:hidden',
              )}
            >
              <span className="sr-only">
                {formatFinancialYear(year.endDate)}: {formatPrice(year.dividendPerShare, market)}
                {words[change]}
                {payout !== null && `, ${formatRoughShare(payout)} of the profit`}
              </span>
              <div
                aria-hidden
                className="flex min-h-0 w-full flex-1 flex-col items-center justify-end"
              >
                <span className="text-[0.625rem] text-muted-foreground">{marks[change]}</span>
                <span className="font-mono whitespace-nowrap">
                  {formatPrice(year.dividendPerShare, market)}
                </span>
                {/* The rest of the height is for the figure above the bar */}
                <div
                  className="mt-1 w-3/5 max-w-10 rounded-t bg-primary"
                  style={{ height: `${(year.dividendPerShare / highest) * 75}%` }}
                />
              </div>
              <div aria-hidden className="w-full border-t pt-1.5 text-center">
                <p className="font-medium">{formatFinancialYear(year.endDate)}</p>
                <p className="text-muted-foreground">
                  {payout === null ? '–' : formatRoughShare(payout)}
                </p>
              </div>
            </li>
          )
        })}
      </ol>
      <p aria-hidden className="pt-2 text-center text-xs text-muted-foreground">
        ▲ raised, ▼ cut. The percentage is the part of the profit that was paid out.
      </p>
    </div>
  )
}

function Payments({ stock: { symbol, market } }: { stock: Stock }) {
  const latest = useDividends([symbol])[0]!.slice(-PAYMENTS).reverse()
  return (
    <table className="w-full self-start text-sm">
      <caption className="pb-1 text-left text-xs text-muted-foreground">Latest payments</caption>
      <thead className="text-xs text-muted-foreground">
        <tr className="h-8 border-b">
          <th className="text-left font-medium">Ex-date</th>
          <th className="text-right font-medium">Per share</th>
        </tr>
      </thead>
      <tbody className="divide-y">
        {latest.map(({ exDate, amount }) => (
          <tr key={exDate} className="h-9">
            <td>{formatDate(Date.parse(exDate))}</td>
            <td className="text-right font-mono">{formatPrice(amount, market)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
