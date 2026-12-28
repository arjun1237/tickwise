import { CheckIcon } from 'lucide-react'

import { useCompanies } from '@/data/queries/ratios'
import { formatAmount, formatGrowth, formatRatio, formatShare } from '@/lib/format/numbers'
import type { TermId } from '@/lib/glossary'
import type { KeyRatios } from '@/lib/schemas/fundamentals'
import { findStrongest, isCompared, type Company } from '@/lib/valuation/peers'
import { Panel } from '@/ui-lib/common/panel'
import { SectionBoundary } from '@/ui-lib/common/section-boundary'
import { Skeleton } from '@/ui-lib/primitives/skeleton'

import type { ComparedStock } from './compared'
import { FigureTable, FigureTableSkeleton } from './figure-table'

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

const hasSeveralSectors = (compared: ComparedStock[]) =>
  new Set(compared.map(({ instrument }) => instrument.sector)).size > 1

/** The fundamentals of each stock in a column of its own. */
export function SideBySide({ compared }: { compared: ComparedStock[] }) {
  return (
    <Panel title="Side by side" note="From the latest yearly accounts">
      <SectionBoundary
        errorTitle="Couldn't load the figures"
        skeleton={<SideBySideSkeleton compared={compared} />}
        resetKey={compared[0]?.instrument.market}
      >
        <SideBySideTable compared={compared} />
      </SectionBoundary>
    </Panel>
  )
}

function SideBySideSkeleton({ compared }: { compared: ComparedStock[] }) {
  return (
    <div className="grid gap-3 p-4">
      <FigureTableSkeleton count={rows.length} />
      <Skeleton
        className={hasSeveralSectors(compared) ? 'h-[6rem] sm:h-[2rem]' : 'h-[3rem] sm:h-[1rem]'}
      />
    </div>
  )
}

function SideBySideTable({ compared }: { compared: ComparedStock[] }) {
  const companies = useCompanies(compared[0]!.instrument.market)
  const columns = compared.flatMap((item) => {
    const company = companies.find(({ symbol }) => symbol === item.instrument.symbol)
    return company ? [{ item, company }] : []
  })
  if (columns.length === 0) return <p className="p-4 text-sm">There are no figures to compare.</p>

  return (
    <div className="grid grid-cols-1 gap-3 p-4">
      <FigureTable
        label="Fundamentals side by side"
        columns={columns.map(({ item }) => ({ item, note: item.instrument.sector }))}
        rows={rows.map(({ name, term, help, show, ratio }) => ({
          name,
          term,
          help,
          figures: columns.map(({ company }) => show(company)),
          marked:
            ratio && isCompared(ratio)
              ? findStrongest(
                  ratio,
                  columns.map(({ company }) => company.ratios[ratio]),
                )
              : [],
        }))}
        markedAs="Strongest"
      />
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
