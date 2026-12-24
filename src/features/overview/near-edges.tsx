import { useState } from 'react'

import { useMarketYear } from '@/data/queries/year'
import { formatShare } from '@/lib/format/numbers'
import { explain } from '@/lib/glossary'
import { nearEdge, type EdgeStock } from '@/lib/market/past-year'
import type { Market } from '@/lib/schemas/market-data'
import { HelpTip } from '@/ui-lib/common/help-tip'
import { Panel } from '@/ui-lib/common/panel'
import { SectionBoundary } from '@/ui-lib/common/section-boundary'
import { Button } from '@/ui-lib/primitives/button'
import { Skeleton } from '@/ui-lib/primitives/skeleton'
import { cn } from '@/ui-lib/utils'

import { listHeight, ROWS } from './layout'
import { StockRow, type StockAction } from './stock-row'

const sides = {
  high: { title: 'Near the 52-week high', isNew: 'New high today', away: 'below' },
  low: { title: 'Near the 52-week low', isNew: 'New low today', away: 'above' },
}
type Side = keyof typeof sides

interface NearEdgesProps {
  market: Market
  /** A control for each row */
  action?: StockAction
  className?: string
}

/**
 * The stocks closest to their highest and lowest price of the year. A list without any stock is
 * left out, and without both there is nothing at all.
 */
export function NearEdges({ market, action, className }: NearEdgesProps) {
  return (
    <SectionBoundary
      errorTitle="Couldn't load the 52-week highs and lows"
      skeleton={<Skeleton className={cn('min-h-82 rounded-xl', className)} />}
      resetKey={market}
    >
      {/* A new market starts with the short lists again */}
      <Lists key={market} market={market} action={action} className={className} />
    </SectionBoundary>
  )
}

function Lists({ market, action, className }: NearEdgesProps) {
  const { rows } = useMarketYear(market)
  const lists = (['high', 'low'] as const)
    .map((side) => ({ side, found: nearEdge(rows, side) }))
    .filter(({ found }) => found.length > 0)
  if (lists.length === 0) return null
  const isPair = lists.length === 2
  return (
    <div
      className={cn(
        'grid gap-4',
        isPair ? 'sm:grid-cols-2 xl:grid-cols-1' : 'xl:self-start',
        className,
      )}
    >
      {lists.map(({ side, found }) => (
        <EdgeList
          key={side}
          side={side}
          found={found}
          // A list on its own has the room of both
          limit={isPair ? ROWS : 2 * ROWS}
          action={action}
        />
      ))}
    </div>
  )
}

function EdgeList({
  side,
  found,
  limit,
  action,
}: {
  side: Side
  found: EdgeStock[]
  limit: number
  action?: StockAction
}) {
  const [showsAll, setShowsAll] = useState(false)
  const { title, isNew } = sides[side]
  return (
    <Panel title={title} help={<HelpTip terms={explain('nearEdge', 'yearRange')} />}>
      <ul className={listHeight}>
        {found.slice(0, showsAll ? undefined : limit).map((row) => (
          <StockRow
            key={row.stock.symbol}
            row={row}
            note={row.isNew ? isNew : undefined}
            figure={
              <span className="text-xs text-muted-foreground">{describeDistance(row, side)}</span>
            }
            action={action}
          />
        ))}
      </ul>
      {found.length > limit && (
        <div className="border-t p-1 text-center">
          <Button
            variant="ghost"
            size="sm"
            aria-expanded={showsAll}
            onClick={() => setShowsAll(!showsAll)}
          >
            {showsAll ? 'Show fewer' : `Show all ${found.length}`}
          </Button>
        </div>
      )}
    </Panel>
  )
}

function describeDistance({ distance }: EdgeStock, side: Side) {
  // Rounds to 0.0%
  if (distance < 0.0005) return `At its ${side}`
  return `${formatShare(distance)} ${sides[side].away}`
}
