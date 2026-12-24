import { Link } from '@tanstack/react-router'
import { CheckIcon, EqualIcon, XIcon } from 'lucide-react'
import { useDeferredValue, useMemo, type ReactNode } from 'react'

import { useCompanies } from '@/data/queries/ratios'
import {
  direction,
  formatAmount,
  formatGrowth,
  formatRatio,
  formatShare,
} from '@/lib/format/numbers'
import { explain } from '@/lib/glossary'
import { formatSelection } from '@/lib/market/comparison'
import { parseSymbol } from '@/lib/market/symbols'
import type { Stock } from '@/lib/schemas/market-data'
import {
  countBetter,
  findStronger,
  rankInSector,
  type Company,
  type ComparedRatio,
  type Comparison,
  type SectorRank,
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
export function StrongerCompanies({
  stock,
  action,
}: {
  stock: Stock
  /** A control for each company, such as a watchlist button */
  action?: (stock: Stock) => ReactNode
}) {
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
          <Result stock={shown} action={action} />
        </div>
      </SectionBoundary>
    </Panel>
  )
}

const cardHeight: Record<Level, string> = { beginner: 'min-h-[18.5rem]', pro: 'min-h-[12.5rem]' }

function StrongerSkeleton() {
  const level = usePreferences((state) => state.level)
  return (
    <div className="grid gap-3 p-4">
      {Array.from({ length: LIMIT }, (_, i) => (
        <Skeleton key={i} className={cardHeight[level]} />
      ))}
      <Skeleton className="h-[7.5rem]" />
    </div>
  )
}

function Result({ stock, action }: { stock: Stock; action?: (stock: Stock) => ReactNode }) {
  const companies = useCompanies(stock.market)
  const result = useMemo(() => {
    const company = companies.find(({ symbol }) => symbol === stock.symbol)
    if (!company) return null
    return {
      company,
      ...findStronger(company, companies, LIMIT),
      ranks: rankInSector(company, companies),
    }
  }, [companies, stock.symbol])
  if (!result) {
    return <p className="p-4 text-sm">There are no figures for {stock.name} to compare.</p>
  }
  const { company: own, checked, stronger, ranks } = result
  return (
    <div className="grid gap-3 p-4 text-sm">
      {stronger.length === 0 && (
        <p className="text-secondary-foreground">
          {checked === 0
            ? 'Tickwise covers no similar company to compare with.'
            : `None of the ${checked} similar companies that Tickwise covers has clearly stronger figures than ${stock.name}.`}
        </p>
      )}
      {stronger.map((found) => (
        <CompanyCard
          key={found.company.symbol}
          found={found}
          own={own}
          action={action?.(found.company.stock)}
        />
      ))}
      {stronger.length > 0 && (
        <Link
          to="/compare"
          search={{
            stocks: formatSelection(
              [own, ...stronger.map(({ company }) => company)].map(({ symbol }) => symbol),
            ),
          }}
          className="justify-self-start rounded-sm text-primary underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Compare these side by side
        </Link>
      )}
      <Ranks ranks={ranks} stock={stock} />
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

const colour = { up: 'text-up', down: 'text-down', flat: 'text-muted-foreground' }

/** How big a company is compared with another: `0.8× HDFCBANK's size`. */
function compareSize(value: number, own: number, ownTicker: string) {
  const times = value / own
  return `${formatRatio(times, times < 0.1 ? 2 : 1)}× ${ownTicker}'s size`
}

function CompanyCard({
  found: { company, link, comparisons },
  own,
  action,
}: {
  found: StrongerCompany
  /** The company of the page */
  own: Company
  action?: ReactNode
}) {
  const level = usePreferences((state) => state.level)
  const { stock, value, yearChange, profitRises } = company
  const { ticker, market } = parseSymbol(stock.symbol)
  const ownTicker = parseSymbol(own.symbol).ticker
  const isCheaper = comparisons.some(
    ({ ratio, result }) => ratio === 'priceToEarnings' && result === 'better',
  )
  return (
    <article
      className={cn('grid content-start gap-2 rounded-lg border bg-inset p-3', cardHeight[level])}
    >
      <div>
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold">
            <Link
              to="/stocks/$symbol"
              params={{ symbol: stock.symbol }}
              className="rounded-sm outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
            >
              {stock.name}
            </Link>
          </h3>
          {action && <div className="-my-2 -mr-2">{action}</div>}
        </div>
        <p className="text-xs text-muted-foreground">
          {link === 'sector' ? `Also in ${stock.sector}` : `Similar size, in ${stock.sector}`} ·
          better on {countBetter(comparisons)} of {comparisons.length}
        </p>
        <p className="text-xs text-muted-foreground">
          Worth {formatAmount(value, market)} · {compareSize(value, own.value, ownTicker)}
        </p>
      </div>
      <table className="w-full text-xs">
        <thead className="text-2xs text-muted-foreground">
          <tr>
            <th className="text-left font-normal">
              <span className="sr-only">Ratio</span>
            </th>
            <th className="pl-2 text-right font-normal">{ticker}</th>
            <th className="pl-2 text-right font-normal">{ownTicker}</th>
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
        <tbody className="[&_tr:first-child>*]:border-t [&_tr:first-child>*]:pt-1.5">
          <ContextRow name={level === 'beginner' ? 'Price over a year' : '1-year price'}>
            {[yearChange, own.yearChange].map((change, i) =>
              change === null ? (
                '–'
              ) : (
                <span key={i} className={colour[direction(Math.round(change * 1000) / 1000)]}>
                  {formatGrowth(change)}
                </span>
              ),
            )}
          </ContextRow>
          <ContextRow name="Years profit rose">
            {[profitRises, own.profitRises].map(({ risen, years }) => `${risen} of ${years}`)}
          </ContextRow>
        </tbody>
      </table>
      {level === 'beginner' && isCheaper && yearChange !== null && yearChange < 0 && (
        <p className="text-xs text-secondary-foreground">
          <strong className="font-semibold text-warning">Look closer:</strong> it costs less for its
          profit partly because the price fell. Find out why first.
        </p>
      )}
    </article>
  )
}

/** A figure that doesn't decide which companies are listed, for both companies. */
function ContextRow({ name, children }: { name: string; children: ReactNode[] }) {
  const [value, own] = children
  return (
    <tr>
      <th scope="row" className="py-0.5 pl-5 text-left font-normal">
        {name}
      </th>
      <td className="py-0.5 pl-2 text-right font-mono font-semibold whitespace-nowrap">{value}</td>
      <td className="py-0.5 pl-2 text-right font-mono whitespace-nowrap text-muted-foreground">
        {own}
      </td>
    </tr>
  )
}

const endings: Partial<Record<Intl.LDMLPluralRule, string>> = { one: 'st', two: 'nd', few: 'rd' }
const ordinals = new Intl.PluralRules('en', { type: 'ordinal' })
const ordinal = (rank: number) => `${rank}${endings[ordinals.select(rank)] ?? 'th'}`

/** Where the company of the page stands in its sector. */
function Ranks({ ranks, stock }: { ranks: SectorRank[]; stock: Stock }) {
  const { ticker } = parseSymbol(stock.symbol)
  if (ranks.length === 0) {
    return (
      <p className="text-xs text-muted-foreground">
        Tickwise covers too few {stock.sector} companies to rank {ticker} among them.
      </p>
    )
  }
  return (
    <div className="grid gap-2 text-xs">
      <h3 className="text-muted-foreground">
        {ticker} among {stock.sector} companies, 1st is best
      </h3>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-1">
        {ranks.map(({ ratio, rank, of }) => (
          <div key={ratio} className="flex justify-between gap-2">
            <dt>{ratios[ratio].name}</dt>
            <dd className="font-mono whitespace-nowrap">
              <span className="font-semibold">{ordinal(rank)}</span>
              <span className="text-muted-foreground"> of {of}</span>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
