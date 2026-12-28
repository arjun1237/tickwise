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
import { usePreferences, type Level } from '@/stores/preferences'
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
  own: string
  earn: string
  risk: string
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
      own: 'A small part of one business that you choose yourself.',
      earn: 'A higher price later, and a dividend if the company pays one.',
      risk: 'Everything depends on this company. If it does badly, nothing makes up for it.',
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
      own: 'A little of every company in an index, through a fund.',
      earn: 'A higher price later, if the companies together are worth more.',
      risk: 'When the whole market falls, the fund falls with it. It takes a small fee every year.',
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
      own: 'A small amount of gold in a vault, through a fund.',
      earn: 'Only a higher price later. Gold pays no profit, dividend or rent.',
      risk: 'The price of gold can fall for years. The fund takes a fee every year.',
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
      own:
        invits > 0
          ? 'A part of a trust that owns offices, malls, power lines or toll roads.'
          : 'A part of a trust that owns buildings, such as malls or warehouses.',
      earn: 'Regular payouts from rent and fees, and a higher price later.',
      risk: 'Payouts can be cut and the price can fall. Part of a payout can be your own money coming back.',
      all: invits > 0 ? 'See all REITs and InvITs' : 'See all REITs',
      screen: emptyScreen('trust'),
      learn: invits > 0 ? 'Learn about REITs and InvITs' : 'Learn about REITs',
      lesson: 'trusts',
    },
  ]
  return ways.filter(({ count }) => count > 0)
}

function Ways({ market }: { market: Market }) {
  const level = usePreferences((state) => state.level)
  const { data: stocks } = useSuspenseQuery(stocksQuery(market))
  const etfs = useEtfFacts(market)
  const trusts = useTrusts(market)
  const index = useIndices(market)[0]
  return (
    <div className="grid gap-3 p-4 text-sm">
      <ul className={columns}>
        {waysOf(stocks.length, countWays(etfs, trusts)).map((way) => (
          <WayCard key={way.title} way={way} market={market} level={level} />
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
  way: { icon: Icon, title, facts, terms, own, earn, risk, all, screen, learn, lesson },
  market,
  level,
}: {
  way: Way
  market: Market
  level: Level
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
      {level === 'beginner' && (
        <dl className="grid gap-2 [&_dd]:text-secondary-foreground [&_dt]:text-xs [&_dt]:text-muted-foreground">
          <div>
            <dt>You own</dt>
            <dd>{own}</dd>
          </div>
          <div>
            <dt>You can earn from</dt>
            <dd>{earn}</dd>
          </div>
          <div>
            <dt>What can go wrong</dt>
            <dd>{risk}</dd>
          </div>
        </dl>
      )}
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

/** The usual heights, in rem as spacing is tighter in Pro. The tallest card of a row sets that of the others. */
const cardHeights: Record<Level, string[]> = {
  beginner: ['min-h-73', 'min-h-78 sm:min-h-73 xl:min-h-78', 'min-h-73'],
  pro: ['min-h-[5.7rem]', 'min-h-[5.7rem]', 'min-h-[5.7rem]'],
}
/** The names of both kinds of trusts take one more line than REITs alone. */
const trustHeights: Record<Level, Record<Market, string>> = {
  beginner: { IN: 'min-h-[21.125rem]', US: 'min-h-78' },
  pro: { IN: 'min-h-[7.28rem]', US: 'min-h-[5.7rem]' },
}

function WaysSkeleton({ market }: { market: Market }) {
  const level = usePreferences((state) => state.level)
  return (
    <div className="grid gap-3 p-4">
      <div className={columns}>
        {[...cardHeights[level], trustHeights[level][market]].map((height, i) => (
          <Skeleton key={i} className={height} />
        ))}
      </div>
      <Skeleton className="h-[6.25rem] sm:h-[3.75rem] xl:h-[2.5rem]" />
    </div>
  )
}
