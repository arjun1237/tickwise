import { createFileRoute } from '@tanstack/react-router'

import { pageTitle } from '@/app/page-title'
import { Comparison } from '@/features/compare'
import { StockSearch } from '@/features/search'
import { choosePair, formatSelection, parseSelection } from '@/lib/market/comparison'
import { performanceRanges, type PerformanceRange } from '@/lib/market/performance'
import { usePreferences } from '@/stores/preferences'

const DEFAULT_RANGE: PerformanceRange = '1Y'

interface CompareSearch {
  /** Such as `NSE:TCS,NSE:INFY` */
  stocks?: string
  /** Left out for the usual one */
  range?: PerformanceRange
  /** The two stocks of the battle. Left out for the first two. */
  battle?: string
}

function compareSearch(
  symbols: string[],
  range: PerformanceRange,
  wanted: string[],
): CompareSearch {
  const pair = formatSelection(choosePair(wanted, symbols) ?? [])
  return {
    stocks: formatSelection(symbols) || undefined,
    range: range === DEFAULT_RANGE ? undefined : range,
    battle: pair === formatSelection(symbols.slice(0, 2)) ? undefined : pair || undefined,
  }
}

// The address holds the whole comparison, so it can be shared as a link
export const Route = createFileRoute('/compare')({
  validateSearch: ({ stocks, range, battle }: Record<string, unknown>) =>
    compareSearch(
      parseSelection(stocks),
      performanceRanges.find((option) => option === range) ?? DEFAULT_RANGE,
      parseSelection(battle),
    ),
  head: pageTitle('Compare'),
  component: ComparePage,
})

function ComparePage() {
  const { stocks, range = DEFAULT_RANGE, battle } = Route.useSearch()
  const navigate = Route.useNavigate()
  const market = usePreferences((state) => state.market)
  const symbols = parseSelection(stocks)
  const pair = parseSelection(battle)
  return (
    <div className="grid grid-cols-1 gap-4">
      <h1 className="text-2xl font-bold tracking-tight">Compare stocks</h1>
      <Comparison
        symbols={symbols}
        range={range}
        battle={pair}
        market={market}
        onSymbolsChange={(next) =>
          void navigate({ search: compareSearch(next, range, pair), resetScroll: false })
        }
        onRangeChange={(next) =>
          void navigate({
            search: compareSearch(symbols, next, pair),
            resetScroll: false,
            replace: true,
          })
        }
        onBattleChange={(next) =>
          void navigate({
            search: compareSearch(symbols, range, next),
            resetScroll: false,
            replace: true,
          })
        }
        search={(exclude, add, onlyMarket) => (
          <StockSearch
            label="Add a stock"
            className="w-full sm:w-80"
            market={market}
            exclude={exclude}
            onlyMarket={onlyMarket}
            onSelect={add}
          />
        )}
      />
    </div>
  )
}
