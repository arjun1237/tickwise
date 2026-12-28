import { CheckIcon } from 'lucide-react'

import { useEtfFacts } from '@/data/queries/etf'
import {
  formatCost,
  formatExactCount,
  formatFee,
  formatRoundMoney,
  formatShare,
} from '@/lib/format/numbers'
import { explain } from '@/lib/glossary'
import { markets } from '@/lib/market/markets'
import { parseAmount } from '@/lib/signals/risk'
import { costOfFee, START_GROWTH } from '@/lib/valuation/fund-cost'
import { useRiskStore } from '@/stores/risk'
import { HelpTip } from '@/ui-lib/common/help-tip'
import { MoneyField } from '@/ui-lib/common/money-field'
import { Panel } from '@/ui-lib/common/panel'
import { SectionBoundary } from '@/ui-lib/common/section-boundary'
import { Skeleton } from '@/ui-lib/primitives/skeleton'

import type { ComparedEtf } from './compared'
import { FigureTable, FigureTableSkeleton, type FigureRow } from './figure-table'

/** Years after which the fee is shown in money */
const YEARS = [1, 10, 20]

/** What each ETF charges, also in money, and how many companies it spreads that money over. */
export function EtfFiguresPanel({ compared }: { compared: ComparedEtf[] }) {
  return (
    <Panel title="Costs and contents" help={<HelpTip terms={explain('fundFee', 'fundContents')} />}>
      <SectionBoundary
        errorTitle="Couldn't load the costs"
        skeleton={
          <div className="grid gap-3 p-4">
            <Skeleton className="h-[3.5rem] sm:max-w-64" />
            <FigureTableSkeleton count={YEARS.length + 3} />
            <Skeleton className="h-[5rem] sm:h-[2rem]" />
          </div>
        }
        resetKey={compared[0]?.instrument.market}
      >
        <EtfFigures compared={compared} />
      </SectionBoundary>
    </Panel>
  )
}

function EtfFigures({ compared }: { compared: ComparedEtf[] }) {
  const { market } = compared[0]!.instrument
  const all = useEtfFacts(market)
  // The same amount as on the page of an ETF
  const invest = useRiskStore((state) => state.amounts[market].invest)
  const change = useRiskStore((state) => state.change)
  const columns = compared.flatMap((item) => {
    const facts = all.find(({ symbol }) => symbol === item.instrument.symbol)
    return facts ? [{ item, facts }] : []
  })
  if (columns.length === 0) return <p className="p-4 text-sm">There are no figures to compare.</p>

  const lowest = Math.min(...columns.map(({ facts }) => facts.yearlyFee))
  const fees = columns.map(({ facts }) => facts.yearlyFee)
  // Nothing to mark if all charge the same
  const cheapest = fees.map((fee) => new Set(fees).size > 1 && fee === lowest)
  const rows: FigureRow[] = [
    {
      name: 'Yearly fee',
      term: 'fundFee',
      help: 'What the fund takes each year',
      figures: fees.map(formatFee),
      marked: cheapest,
    },
    ...YEARS.map((years): FigureRow => ({
      name: years === 1 ? 'Cost in a year' : `Cost in ${years} years`,
      term: 'fundFee',
      help:
        invest === null
          ? 'Enter an amount above'
          : `The fee on ${formatRoundMoney(invest, market)}, with lost growth`,
      figures: fees.map((fee) =>
        invest === null
          ? null
          : formatCost(costOfFee(invest, fee, START_GROWTH, years).cost, market),
      ),
    })),
  ]
  // A gold fund has none, and a row without any figure says nothing
  if (columns.some(({ facts }) => facts.companies)) {
    rows.push(
      {
        name: 'Companies',
        term: 'fundContents',
        help: 'How many it holds a part of',
        figures: columns.map(({ facts: { companies, holds } }) =>
          companies ? formatExactCount(companies.companyCount, market) : holds && 'None',
        ),
      },
      {
        name: 'Largest one',
        term: 'indexWeight',
        help: 'Its part of the whole fund',
        figures: columns.map(({ facts: { companies, holds } }) =>
          companies ? formatShare(companies.largestWeight) : holds && 'None',
        ),
      },
    )
  }

  return (
    <div className="grid grid-cols-1 gap-3 p-4 text-sm">
      <div className="sm:max-w-64">
        {/* A new market has its own currency and amount */}
        <MoneyField
          key={market}
          label="Amount to invest once"
          value={invest}
          sign={formatRoundMoney(0, market).replace('0', '')}
          locale={markets[market].locale}
          parse={parseAmount}
          onChange={(amount) => change(market, { invest: amount })}
        />
      </div>
      <FigureTable
        label="Costs and contents side by side"
        columns={columns.map(({ item, facts }) => ({ item, note: facts.tracks.name }))}
        rows={rows}
        markedAs="Lowest"
      />
      <p className="text-xs text-muted-foreground">
        <CheckIcon aria-hidden className="mr-1 inline size-3.5 text-up" />
        marks the lowest fee. It only decides between funds that follow the same thing, which is
        written below each name. The costs assume that the money grows by{' '}
        {formatShare(START_GROWTH)} a year before the fee. That is an example, not a forecast. What
        your broker charges and taxes aren&apos;t included.
      </p>
    </div>
  )
}
