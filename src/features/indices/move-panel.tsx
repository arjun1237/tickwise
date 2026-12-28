import { Link } from '@tanstack/react-router'

import { useIndexMembers } from '@/data/queries/index-companies'
import {
  direction,
  formatExactCount,
  formatLevelMove,
  formatPercent,
  formatShare,
} from '@/lib/format/numbers'
import { explainIndexMove, type IndexMember } from '@/lib/market/index-moves'
import { dayChange } from '@/lib/market/overview'
import type { Market, MarketIndex } from '@/lib/schemas/market-data'
import { Skeleton } from '@/ui-lib/primitives/skeleton'
import { cn } from '@/ui-lib/utils'

import { IndexSection } from './section'

/** Companies shown on each side */
const SHOWN = 4
const colour = { up: 'text-up', down: 'text-down', flat: 'text-muted-foreground' }

/** Which companies pushed an index up or pulled it down today, in index points. */
export const IndexMovePanel = ({ index }: { index: MarketIndex }) => (
  <IndexSection
    index={index}
    title="What moved it today"
    term="indexPoints"
    errorTitle="Couldn't load what moved the index"
    skeleton={<MoveSkeleton />}
    content={Move}
  />
)

const MoveSkeleton = () => (
  <div className="grid gap-4 p-4">
    <Skeleton className="h-15" />
    <Skeleton className="h-52" />
    <Skeleton className="h-52" />
    <Skeleton className="h-19" />
  </div>
)

function Move({ index }: { index: MarketIndex }) {
  const { market, name } = index
  const { members, companyCount, quote } = useIndexMembers(index)
  const { total, up, down, others } = explainIndexMove(members, quote)
  const strongest = [up[0], down[0]]
    .filter((member) => member !== undefined)
    .toSorted((a, b) => Math.abs(b.points) - Math.abs(a.points))[0]
  const rising = members.filter(({ quote: own }) => direction(dayChange(own)) === 'up').length
  const uncovered = companyCount - members.length
  // One scale for both sides, so the bars can be compared
  const longest = Math.abs(strongest?.points ?? 1)
  return (
    <div className="grid gap-4 p-4 text-sm">
      <p className="text-secondary-foreground">
        {strongest ? (
          <>
            <strong className="font-semibold text-foreground">
              {strongest.stock.name} {strongest.points > 0 ? 'pushed' : 'pulled'} the most.
            </strong>{' '}
            It moved {formatPercent(dayChange(strongest.quote))} and makes up{' '}
            {formatShare(strongest.weight)} of the {name}.
          </>
        ) : (
          'No covered company has moved the index yet.'
        )}{' '}
        {rising} of the {members.length} covered companies are up.
      </p>
      <Side title="Pushed it up" members={up} longest={longest} market={market} />
      <Side title="Pulled it down" members={down} longest={longest} market={market} />
      <dl className="grid gap-1.5 border-t pt-3">
        {uncovered > 0 && (
          <Sum
            name={`${formatExactCount(uncovered, market)} companies not covered`}
            points={others}
            market={market}
          />
        )}
        <Sum name={`${name} today`} points={total} market={market} isTotal />
      </dl>
    </div>
  )
}

function Side({
  title,
  members,
  longest,
  market,
}: {
  title: string
  members: IndexMember[]
  longest: number
  market: Market
}) {
  const shown = members.slice(0, SHOWN)
  const rest = members.slice(SHOWN)
  const restPoints = rest.reduce((sum, { points }) => sum + points, 0)
  return (
    <section aria-label={title} className="grid content-start gap-1">
      <div className="flex justify-between text-xs text-muted-foreground">
        <h3>{title}</h3>
        <span>Points</span>
      </div>
      {shown.length === 0 && (
        <p className="py-2 text-muted-foreground">None of the covered companies.</p>
      )}
      <ul>
        {shown.map(({ stock, quote, points }) => (
          <li key={stock.symbol} className="relative rounded-md py-1.5 hover:bg-accent">
            <div className="flex items-baseline justify-between gap-3">
              <Link
                to="/stocks/$symbol"
                params={{ symbol: stock.symbol }}
                // Stretched over the row, so all of it can be clicked
                className="min-w-0 truncate font-medium outline-none after:absolute after:inset-0 focus-visible:after:rounded-md focus-visible:after:ring-2 focus-visible:after:ring-ring"
              >
                {stock.name}
              </Link>
              <span className="flex shrink-0 items-baseline gap-2 font-mono">
                <span className="text-xs text-muted-foreground">
                  {formatPercent(dayChange(quote))}
                </span>
                <Points points={points} market={market} />
              </span>
            </div>
            <div aria-hidden className="mt-1 h-1 rounded-full bg-border">
              <div
                className={cn('h-full rounded-full', points > 0 ? 'bg-up' : 'bg-down')}
                style={{ width: `${(Math.abs(points) / longest) * 100}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
      {rest.length > 0 && (
        <p className="flex justify-between text-xs text-muted-foreground">
          {rest.length} more
          <Points points={restPoints} market={market} />
        </p>
      )}
    </section>
  )
}

function Points({ points, market }: { points: number; market: Market }) {
  const text = formatLevelMove(points, market)
  const way = text.startsWith('+') ? 'up' : text.startsWith('−') ? 'down' : 'flat'
  return <span className={cn('font-mono', colour[way])}>{text}</span>
}

const Sum = ({
  name,
  points,
  market,
  isTotal = false,
}: {
  name: string
  points: number
  market: Market
  isTotal?: boolean
}) => (
  <div className={cn('flex justify-between gap-3', isTotal && 'font-semibold')}>
    <dt>{name}</dt>
    <dd>
      <Points points={points} market={market} />
    </dd>
  </div>
)
