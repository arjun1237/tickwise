import { useMarketQuotes } from '@/data/queries/market-quotes'
import { useUnusualMoves } from '@/data/queries/year'
import { dayChange, topMovers } from '@/lib/market/overview'
import type { Market } from '@/lib/schemas/market-data'
import { Change } from '@/ui-lib/common/change'
import { Panel } from '@/ui-lib/common/panel'
import { SectionBoundary } from '@/ui-lib/common/section-boundary'

import { listHeight, ROWS } from './layout'
import { NoStocks, StockRow, StockRowsSkeleton, type StockAction } from './stock-row'
import { describeMove } from './unusual-words'

const lists = {
  gainers: { title: 'Top gainers', tint: 'up', empty: 'No stock is up today.' },
  losers: { title: 'Top losers', tint: 'down', empty: 'No stock is down today.' },
} as const

interface TopMoversProps {
  market: Market
  list: keyof typeof lists
  /** A control for each row */
  action?: StockAction
}

/** The stocks that rose or fell most today, and which of those moves are rare for the stock. */
export function TopMovers(props: TopMoversProps) {
  return (
    <Panel title={lists[props.list].title} tint={lists[props.list].tint}>
      <SectionBoundary
        errorTitle="Couldn't load the prices"
        skeleton={<StockRowsSkeleton />}
        resetKey={props.market}
      >
        <Movers {...props} />
      </SectionBoundary>
    </Panel>
  )
}

function Movers({ market, list, action }: TopMoversProps) {
  const rows = topMovers(useMarketQuotes(market), ROWS)[list]
  const unusual = useUnusualMoves(market)
  if (rows.length === 0) return <NoStocks>{lists[list].empty}</NoStocks>
  return (
    <ul className={listHeight}>
      {rows.map((row) => {
        const move = unusual.get(row.stock.symbol)
        return (
          <StockRow
            key={row.stock.symbol}
            row={row}
            note={move && describeMove(move)}
            figure={<Change ratio={dayChange(row.quote)} className="text-xs" />}
            action={action}
          />
        )
      })}
    </ul>
  )
}
