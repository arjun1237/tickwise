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
import { NoStocks, StockRow, type StockAction } from './stock-row'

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

const columns = 'grid gap-4 sm:grid-cols-2 xl:grid-cols-1 xl:grid-rows-2'

/** The stocks closest to their highest and lowest price of the year. */
export function NearEdges({ market, action, className }: NearEdgesProps) {
  return (
    <SectionBoundary
      errorTitle="Couldn't load the 52-week highs and lows"
      skeleton={
        <div className={cn(columns, className)}>
          <Skeleton className="min-h-82 rounded-xl" />
          <Skeleton className="min-h-82 rounded-xl" />
        </div>
      }
      resetKey={market}
    >
      {/* A new market starts with the short lists again */}
      <Lists key={market} market={market} action={action} className={className} />
    </SectionBoundary>
  )
}

function Lists({ market, action, className }: NearEdgesProps) {
  const { rows } = useMarketYear(market)
  return (
    <div className={cn(columns, className)}>
      <EdgeList side="high" found={nearEdge(rows, 'high')} action={action} />
      <EdgeList side="low" found={nearEdge(rows, 'low')} action={action} />
    </div>
  )
}

function EdgeList({
  side,
  found,
  action,
}: {
  side: Side
  found: EdgeStock[]
  action?: StockAction
}) {
  const [showsAll, setShowsAll] = useState(false)
  const { title, isNew } = sides[side]
  return (
    <Panel title={title} help={<HelpTip terms={explain('nearEdge', 'yearRange')} />}>
      {found.length === 0 && (
        <NoStocks>{`No stock is within 2% of its ${side}. That is common.`}</NoStocks>
      )}
      {found.length > 0 && (
        <ul className={listHeight}>
          {found.slice(0, showsAll ? undefined : ROWS).map((row) => (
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
      )}
      {found.length > ROWS && (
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
