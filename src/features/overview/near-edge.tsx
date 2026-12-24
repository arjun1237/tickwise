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

import { listHeight, ROWS } from './layout'
import { NoStocks, StockRow, StockRowsSkeleton, type StockAction } from './stock-row'

const sides = {
  high: {
    title: 'Near the 52-week high',
    empty: 'No stock is within 2% of its high. That is common.',
    isNew: 'New high today',
    away: 'below',
  },
  low: {
    title: 'Near the 52-week low',
    empty: 'No stock is within 2% of its low. That is common.',
    isNew: 'New low today',
    away: 'above',
  },
}

interface NearEdgeProps {
  market: Market
  side: keyof typeof sides
  /** A control for each row */
  action?: StockAction
}

/** The stocks closest to their highest or lowest price of the year. */
export function NearEdge(props: NearEdgeProps) {
  const { market, side } = props
  return (
    <Panel title={sides[side].title} help={<HelpTip terms={explain('nearEdge', 'yearRange')} />}>
      <SectionBoundary
        errorTitle="Couldn't load the past year"
        skeleton={<StockRowsSkeleton />}
        resetKey={market}
      >
        {/* A new market starts with the short list again */}
        <EdgeList key={market} {...props} />
      </SectionBoundary>
    </Panel>
  )
}

function EdgeList({ market, side, action }: NearEdgeProps) {
  const [showsAll, setShowsAll] = useState(false)
  const { year, rows } = useMarketYear(market)
  const found = nearEdge(rows, side)
  const { empty, isNew } = sides[side]
  if (year.times.length === 0 || found.length === 0) return <NoStocks>{empty}</NoStocks>
  return (
    <>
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
    </>
  )
}

function describeDistance({ distance }: EdgeStock, side: NearEdgeProps['side']) {
  // Rounds to 0.0%
  if (distance < 0.0005) return `At its ${side}`
  return `${formatShare(distance)} ${sides[side].away}`
}
