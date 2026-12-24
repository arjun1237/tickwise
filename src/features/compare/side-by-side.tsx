import { CheckIcon } from 'lucide-react'

import { useCompaniesOf } from '@/data/queries/ratios'
import { formatAmount, formatGrowth, formatRatio, formatShare } from '@/lib/format/numbers'
import { explain, type TermId } from '@/lib/glossary'
import type { KeyRatios } from '@/lib/schemas/fundamentals'
import { findStrongest, isCompared, type Company } from '@/lib/valuation/peers'
import { usePreferences, type Level } from '@/stores/preferences'
import { HelpTip } from '@/ui-lib/common/help-tip'
import { Panel } from '@/ui-lib/common/panel'
import { SectionBoundary } from '@/ui-lib/common/section-boundary'
import { Skeleton } from '@/ui-lib/primitives/skeleton'
import { cn } from '@/ui-lib/utils'

import { marketsOf, type ComparedStock } from './compared'
import { StockLink } from './compared-stock'

interface Row {
  name: string
  term: TermId
  /** What it says, for beginners */
  help: string
  /** Nothing if it can't be worked out for this company */
  show: (company: Company) => string | null
  /** The ratio to find the strongest company by */
  ratio?: keyof KeyRatios
}

const ratioRow = (
  ratio: keyof KeyRatios,
  name: string,
  help: string,
  term: TermId,
  format: (value: number) => string,
): Row => ({
  name,
  term,
  help,
  ratio,
  show: ({ ratios }) => (ratios[ratio] === null ? null : format(ratios[ratio])),
})

const rows: Row[] = [
  {
    name: 'Market cap',
    term: 'marketCap',
    help: 'What the whole company is worth',
    show: ({ value, stock }) => formatAmount(value, stock.market),
  },
  ratioRow('priceToEarnings', 'P/E ratio', 'What 1 of yearly profit costs', 'pe', (value) =>
    formatRatio(value),
  ),
  ratioRow('returnOnEquity', 'ROE', "What it earns on owners' money", 'roe', formatShare),
  ratioRow(
    'debtToEquity',
    'Debt / Equity',
    "Debt for 1 of owners' money",
    'debtToEquity',
    (value) => formatRatio(value, 2),
  ),
  ratioRow(
    'earningsGrowth',
    'EPS growth (3-yr)',
    'How fast profit grew each year',
    'epsGrowth',
    formatGrowth,
  ),
  ratioRow(
    'dividendYield',
    'Dividend yield',
    'Cash paid out, as a share of the price',
    'dividendYield',
    formatShare,
  ),
  {
    name: 'Years profit rose',
    term: 'netProfit',
    help: 'How steadily profit grew',
    show: ({ profitRises: { risen, years } }) => `${risen} of ${years}`,
  },
]

// In rem, because Pro mode shrinks spacing but not text
const rowHeight: Record<Level, number> = { beginner: 3.75, pro: 2.5 }
const HEADING = 3.5

const hasSeveralSectors = (compared: ComparedStock[]) =>
  new Set(compared.map(({ stock }) => stock.sector)).size > 1

/** The fundamentals of each stock in a column of its own. */
export function SideBySide({ compared }: { compared: ComparedStock[] }) {
  return (
    <Panel title="Side by side" note="From the latest yearly accounts">
      <SectionBoundary
        errorTitle="Couldn't load the figures"
        skeleton={<SideBySideSkeleton compared={compared} />}
        resetKey={marketsOf(compared).join()}
      >
        <SideBySideTable compared={compared} />
      </SectionBoundary>
    </Panel>
  )
}

function SideBySideSkeleton({ compared }: { compared: ComparedStock[] }) {
  const level = usePreferences((state) => state.level)
  return (
    <div className="grid gap-3 p-4">
      <Skeleton style={{ height: `${HEADING + rows.length * rowHeight[level]}rem` }} />
      <Skeleton
        className={hasSeveralSectors(compared) ? 'h-[6rem] sm:h-[2rem]' : 'h-[3rem] sm:h-[1rem]'}
      />
    </div>
  )
}

function SideBySideTable({ compared }: { compared: ComparedStock[] }) {
  const level = usePreferences((state) => state.level)
  const companies = useCompaniesOf(marketsOf(compared))
  const columns = compared.flatMap((item) => {
    const company = companies.find(({ symbol }) => symbol === item.stock.symbol)
    return company ? [{ item, company }] : []
  })
  if (columns.length === 0) return <p className="p-4 text-sm">There are no figures to compare.</p>

  return (
    <div className="grid grid-cols-1 gap-3 p-4">
      {/* Focusable, so the keyboard can scroll it sideways on narrow screens. Relative, so the text
          for screen readers scrolls with it instead of widening the page. */}
      <div
        role="region"
        aria-label="Fundamentals side by side"
        tabIndex={0}
        className="relative overflow-x-auto rounded-xl border outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {/* Lines are on the cells: the sticky column would cover those of the rows */}
        <table className="w-full border-separate border-spacing-0 text-sm">
          <thead className="bg-inset">
            <tr style={{ height: `${HEADING}rem` }}>
              <th className="sticky left-0 z-10 bg-inset px-3.5 text-left text-xs font-medium text-muted-foreground">
                Figure
              </th>
              {columns.map(({ item }) => (
                <th key={item.stock.symbol} className="px-3.5 text-right whitespace-nowrap">
                  <StockLink compared={item} />
                  <span className="block text-2xs font-normal text-muted-foreground">
                    {item.stock.sector}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="[&_td]:border-t [&_th]:border-t">
            {rows.map(({ name, term, help, show, ratio }) => {
              const strongest =
                ratio && isCompared(ratio)
                  ? findStrongest(
                      ratio,
                      columns.map(({ company }) => company.ratios[ratio]),
                    )
                  : []
              return (
                <tr key={name} style={{ height: `${rowHeight[level]}rem` }}>
                  <th
                    scope="row"
                    className="sticky left-0 z-10 bg-card px-3.5 text-left font-medium"
                  >
                    <span className="flex items-center gap-1.5 max-sm:w-28 sm:whitespace-nowrap">
                      {name}
                      <HelpTip terms={explain(term)} />
                    </span>
                    {level === 'beginner' && (
                      <span className="hidden text-xs font-normal text-muted-foreground sm:block">
                        {help}
                      </span>
                    )}
                  </th>
                  {columns.map(({ item, company }, i) => (
                    <td
                      key={item.stock.symbol}
                      className="px-3.5 text-right font-mono whitespace-nowrap"
                    >
                      <Value text={show(company)} isStrongest={strongest[i] ?? false} />
                    </td>
                  ))}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-muted-foreground">
        <CheckIcon aria-hidden className="mr-1 inline size-3.5 text-up" />
        marks the strongest figure, or several that are close. Market cap and dividends have no
        better or worse.
        {hasSeveralSectors(compared) &&
          ' These companies are in different sectors, where normal P/E and debt differ, so the comparison with their own sector below is fairer.'}
      </p>
    </div>
  )
}

function Value({ text, isStrongest }: { text: string | null; isStrongest: boolean }) {
  if (text === null) {
    return (
      <span className="text-muted-foreground">
        <span aria-hidden>–</span>
        <span className="sr-only">Not available</span>
      </span>
    )
  }
  return (
    <span className={cn('inline-flex items-center gap-1', isStrongest && 'font-semibold')}>
      {isStrongest && (
        <>
          <CheckIcon aria-hidden className="size-3.5 text-up" />
          <span className="sr-only">Strongest: </span>
        </>
      )}
      {text}
    </span>
  )
}
