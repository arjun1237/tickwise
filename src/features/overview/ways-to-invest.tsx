import { useSuspenseQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { Building2Icon, CoinsIcon, LayersIcon, StoreIcon, type LucideIcon } from 'lucide-react'

import { useEtfFacts } from '@/data/queries/etf'
import { useIndices, useTrusts } from '@/data/queries/instruments'
import { stocksQuery } from '@/data/queries/stocks'
import { formatFee } from '@/lib/format/numbers'
import { explain, type LessonAnchor, type TermId } from '@/lib/glossary'
import { countWays, type FundCount } from '@/lib/market/ways'
import type { Market } from '@/lib/schemas/market-data'
import { emptyScreen, type Screen } from '@/lib/screener/filters'
import { toSearch } from '@/lib/screener/link'
import { HelpTip } from '@/ui-lib/common/help-tip'
import { Panel } from '@/ui-lib/common/panel'
import { SectionBoundary } from '@/ui-lib/common/section-boundary'
import { Skeleton } from '@/ui-lib/primitives/skeleton'

const link =
  'rounded-sm underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring'
const columns = 'grid gap-3 sm:grid-cols-2 xl:grid-cols-4'

/** What can be bought besides a single company. It explains each way and never ranks them. */
export const WaysToInvest = ({ market }: { market: Market }) => (
  <Panel
    title="Ways to invest"
    note="From a single company to gold and property"
    help={<HelpTip terms={explain('share', 'etf', 'index')} />}
  >
    <SectionBoundary
      errorTitle="Couldn't load the ways to invest"
      skeleton={<WaysSkeleton market={market} />}
      resetKey={market}
    >
      <Ways market={market} />
    </SectionBoundary>
  </Panel>
)

interface Way {
  icon: LucideIcon
  title: string
  /** What it is called, and how many there are */
  facts: string
  terms: TermId[]
  /** Leads to all of them in the Screener */
  all: string
  screen: Screen
  /** Leads to the lesson */
  learn: string
  lesson: LessonAnchor
}

const counted = (count: number, one: string) => `${count} ${one}${count === 1 ? '' : 's'}`

const describeFunds = ({ count, lowestFee }: FundCount, one: string) =>
  counted(count, one) + (lowestFee === null ? '' : `, fees from ${formatFee(lowestFee)} a year`)

function waysOf(
  stockCount: number,
  { companies, gold, reits, invits }: ReturnType<typeof countWays>,
) {
  const ways: (Way & { count: number })[] = [
    {
      count: stockCount,
      icon: StoreIcon,
      title: 'One company',
      facts: counted(stockCount, 'stock'),
      terms: ['share', 'dividend'],
      all: 'See all stocks',
      screen: emptyScreen('stock'),
      learn: 'Learn about shares',
      lesson: 'share',
    },
    {
      count: companies.count,
      icon: LayersIcon,
      title: 'Many companies at once',
      facts: describeFunds(companies, 'ETF'),
      terms: ['etf', 'followingIndex', 'fundFee'],
      all: 'See these ETFs',
      screen: { type: 'etf', groups: ['manySectors', 'oneSector'], filters: [] },
      learn: 'Learn about ETFs',
      lesson: 'etfs',
    },
    {
      count: gold.count,
      icon: CoinsIcon,
      title: 'Gold',
      facts: describeFunds(gold, 'gold ETF'),
      terms: ['goldEtf', 'fundFee'],
      all: 'See all gold ETFs',
      screen: { type: 'etf', groups: ['gold'], filters: [] },
      learn: 'Learn about gold',
      lesson: 'gold',
    },
    {
      count: reits + invits,
      icon: Building2Icon,
      title: invits > 0 ? 'Buildings and roads' : 'Buildings',
      facts: [reits > 0 && counted(reits, 'REIT'), invits > 0 && counted(invits, 'InvIT')]
        .filter(Boolean)
        .join(' and '),
      terms: invits > 0 ? ['reit', 'invit', 'trustPayout'] : ['reit', 'trustPayout'],
      all: invits > 0 ? 'See all REITs and InvITs' : 'See all REITs',
      screen: emptyScreen('trust'),
      learn: invits > 0 ? 'Learn about REITs and InvITs' : 'Learn about REITs',
      lesson: 'trusts',
    },
  ]
  return ways.filter(({ count }) => count > 0)
}

function Ways({ market }: { market: Market }) {
  const { data: stocks } = useSuspenseQuery(stocksQuery(market))
  const etfs = useEtfFacts(market)
  const trusts = useTrusts(market)
  const index = useIndices(market)[0]
  return (
    <div className="grid gap-3 p-4 text-sm">
      <ul className={columns}>
        {waysOf(stocks.length, countWays(etfs, trusts)).map((way) => (
          <WayCard key={way.title} way={way} market={market} />
        ))}
      </ul>
      <p className="text-secondary-foreground">
        {index && (
          <>
            Nobody can buy an index itself. The page of the{' '}
            <Link to="/indices/$index" params={{ index: index.symbol }} className={link}>
              {index.name}
            </Link>{' '}
            shows its companies and the ETFs that follow it.{' '}
          </>
        )}
        You can lose money with all of these. Which one suits you depends on your own plans, and
        this isn&apos;t advice.
      </p>
    </div>
  )
}

function WayCard({
  way: { icon: Icon, title, facts, terms, all, screen, learn, lesson },
  market,
}: {
  way: Way
  market: Market
}) {
  return (
    <li className="flex flex-col gap-3 rounded-lg border bg-inset p-3">
      <div className="flex items-start gap-2.5">
        <Icon aria-hidden className="mt-0.5 size-5 shrink-0 text-primary" />
        <div className="grid gap-0.5">
          <div className="flex items-center gap-1.5">
            <h3 className="font-semibold">{title}</h3>
            <HelpTip terms={explain(...terms)} />
          </div>
          <p className="text-xs text-muted-foreground">{facts}</p>
        </div>
      </div>
      <div className="mt-auto flex flex-wrap gap-x-4 gap-y-1.5">
        <Link to="/screener" search={toSearch(screen, market)} className={`${link} text-primary`}>
          {all}
        </Link>
        <Link to="/learn" hash={lesson} className={`${link} text-secondary-foreground`}>
          {learn}
        </Link>
      </div>
    </li>
  )
}

/**
 * The usual height, in rem as spacing is tighter on pages. The tallest card of a row sets that of
 * the others.
 */
const cardHeight = 'min-h-[5.7rem]'
/** The names of both kinds of trusts take one more line than REITs alone. */
const trustHeight: Record<Market, string> = { IN: 'min-h-[7.28rem]', US: cardHeight }

function WaysSkeleton({ market }: { market: Market }) {
  return (
    <div className="grid gap-3 p-4">
      <div className={columns}>
        {[cardHeight, cardHeight, cardHeight, trustHeight[market]].map((height, i) => (
          <Skeleton key={i} className={height} />
        ))}
      </div>
      <Skeleton className="h-[6.25rem] sm:h-[3.75rem] xl:h-[2.5rem]" />
    </div>
  )
}
