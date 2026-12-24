import { Link } from '@tanstack/react-router'
import { CheckIcon, EqualIcon, XIcon } from 'lucide-react'
import { useDeferredValue, useMemo } from 'react'

import { useCompanies } from '@/data/queries/ratios'
import { formatGrowth, formatRatio, formatShare } from '@/lib/format/numbers'
import { explain } from '@/lib/glossary'
import { parseSymbol } from '@/lib/market/symbols'
import type { Stock } from '@/lib/schemas/market-data'
import {
  countBetter,
  findStronger,
  type ComparedRatio,
  type Comparison,
  type StrongerCompany,
} from '@/lib/valuation/peers'
import { usePreferences, type Level } from '@/stores/preferences'
import { HelpTip } from '@/ui-lib/common/help-tip'
import { Panel } from '@/ui-lib/common/panel'
import { SectionBoundary } from '@/ui-lib/common/section-boundary'
import { Skeleton } from '@/ui-lib/primitives/skeleton'
import { cn } from '@/ui-lib/utils'

const LIMIT = 2

/** Similar companies whose ratios are clearly stronger, for someone who looks at this stock. */
export function StrongerCompanies({ stock }: { stock: Stock }) {
  // Deferred, so the old list stays visible until the companies of another market have loaded
  const shown = useDeferredValue(stock)
  const isChanging = shown.symbol !== stock.symbol
  return (
    <Panel title="Stronger similar companies" help={<HelpTip terms={explain('similarCompany')} />}>
      <SectionBoundary
        errorTitle="Couldn't load similar companies"
        skeleton={<StrongerSkeleton />}
        resetKey={shown.market}
      >
        <div
          aria-busy={isChanging}
          className={cn('transition-opacity', isChanging && 'opacity-50')}
        >
          <Result stock={shown} />
        </div>
      </SectionBoundary>
    </Panel>
  )
}

const cardHeight: Record<Level, string> = { beginner: 'min-h-[13.5rem]', pro: 'min-h-[9.5rem]' }

function StrongerSkeleton() {
  const level = usePreferences((state) => state.level)
  return (
    <div className="grid gap-3 p-4">
      {Array.from({ length: LIMIT }, (_, i) => (
        <Skeleton key={i} className={cardHeight[level]} />
      ))}
      <Skeleton className="h-[2rem]" />
    </div>
  )
}

function Result({ stock }: { stock: Stock }) {
  const companies = useCompanies(stock.market)
  const result = useMemo(() => {
    const company = companies.find(({ symbol }) => symbol === stock.symbol)
    return company && findStronger(company, companies, LIMIT)
  }, [companies, stock.symbol])
  const { checked, stronger } = result ?? { checked: 0, stronger: [] }
  return (
    <div className="grid gap-3 p-4 text-sm">
      {stronger.length === 0 && (
        <p className="text-secondary-foreground">
          {checked === 0
            ? 'Tickwise covers no similar company to compare with.'
            : `None of the ${checked} similar companies that Tickwise covers has clearly stronger figures than ${stock.name}.`}
        </p>
      )}
      {stronger.map((company) => (
        <CompanyCard key={company.stock.symbol} company={company} than={stock} />
      ))}
      <p className="text-xs text-muted-foreground">
        Compares yearly accounts and prices only. Stronger figures don&apos;t mean the price will
        rise. Not advice to switch.
      </p>
    </div>
  )
}

const ratios: Record<
  ComparedRatio,
  { name: string; format: (value: number) => string; words: Record<Comparison['result'], string> }
> = {
  priceToEarnings: {
    name: 'P/E ratio',
    format: (value) => formatRatio(value),
    words: {
      better: 'Costs less for its profit',
      similar: 'Costs as much for its profit',
      worse: 'Costs more for its profit',
    },
  },
  returnOnEquity: {
    name: 'ROE',
    format: formatShare,
    words: {
      better: "Earns more on owners' money",
      similar: "Earns as much on owners' money",
      worse: "Earns less on owners' money",
    },
  },
  debtToEquity: {
    name: 'Debt / Equity',
    format: (value) => formatRatio(value, 2),
    words: { better: 'Has less debt', similar: 'Has as much debt', worse: 'Has more debt' },
  },
  earningsGrowth: {
    name: 'EPS growth',
    format: formatGrowth,
    words: {
      better: 'Profit has grown faster',
      similar: 'Profit has grown as fast',
      worse: 'Profit has grown more slowly',
    },
  },
}

const marks = {
  better: { icon: CheckIcon, colour: 'text-up', label: 'Better' },
  similar: { icon: EqualIcon, colour: 'text-muted-foreground', label: 'Similar' },
  worse: { icon: XIcon, colour: 'text-down', label: 'Worse' },
}

function CompanyCard({
  company: { stock, link, comparisons },
  than,
}: {
  company: StrongerCompany
  /** The stock of the page */
  than: Stock
}) {
  const level = usePreferences((state) => state.level)
  const [ticker, thanTicker] = [stock, than].map(({ symbol }) => parseSymbol(symbol).ticker)
  return (
    <article
      className={cn('grid content-start gap-2 rounded-lg border bg-inset p-3', cardHeight[level])}
    >
      <div>
        <h3 className="font-semibold">
          <Link
            to="/stocks/$symbol"
            params={{ symbol: stock.symbol }}
            className="rounded-sm outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
          >
            {stock.name}
          </Link>
        </h3>
        <p className="text-xs text-muted-foreground">
          {link === 'sector' ? `Also in ${stock.sector}` : `Similar size, in ${stock.sector}`} ·
          better on {countBetter(comparisons)} of {comparisons.length}
        </p>
      </div>
      <table className="w-full text-xs">
        <thead className="text-2xs text-muted-foreground">
          <tr>
            <th className="text-left font-normal">
              <span className="sr-only">Ratio</span>
            </th>
            <th className="pl-2 text-right font-normal">{ticker}</th>
            <th className="pl-2 text-right font-normal">{thanTicker}</th>
          </tr>
        </thead>
        <tbody>
          {comparisons.map(({ ratio, value, other, result }) => {
            const { name, format, words } = ratios[ratio]
            const { icon: Icon, colour, label } = marks[result]
            return (
              <tr key={ratio}>
                <th scope="row" className="py-0.5 text-left font-normal">
                  <span className="flex gap-1.5">
                    <Icon aria-hidden className={cn('mt-px size-3.5 shrink-0', colour)} />
                    <span>
                      {level === 'beginner' ? (
                        <>
                          {words[result]}
                          <span className="block text-2xs text-muted-foreground">{name}</span>
                        </>
                      ) : (
                        <>
                          <span className="sr-only">{label}: </span>
                          {name}
                        </>
                      )}
                    </span>
                  </span>
                </th>
                <td className="py-0.5 pl-2 text-right align-top font-mono font-semibold">
                  {format(value)}
                </td>
                <td className="py-0.5 pl-2 text-right align-top font-mono text-muted-foreground">
                  {format(other)}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </article>
  )
}
