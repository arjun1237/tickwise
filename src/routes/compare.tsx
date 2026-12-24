import { createFileRoute } from '@tanstack/react-router'

import { pageTitle } from '@/app/page-title'
import { Comparison } from '@/features/compare'
import { StockSearch } from '@/features/search'
import { formatSelection, parseSelection } from '@/lib/market/comparison'
import { performanceRanges, type PerformanceRange } from '@/lib/market/performance'
import { usePreferences } from '@/stores/preferences'

const DEFAULT_RANGE: PerformanceRange = '1Y'

interface CompareSearch {
  /** Such as `NSE:TCS,NSE:INFY` */
  stocks?: string
  /** Left out for the usual one */
  range?: PerformanceRange
}

const compareSearch = (symbols: string[], range: PerformanceRange): CompareSearch => ({
  stocks: formatSelection(symbols) || undefined,
  range: range === DEFAULT_RANGE ? undefined : range,
})

// The address holds the whole comparison, so it can be shared as a link
export const Route = createFileRoute('/compare')({
  validateSearch: ({ stocks, range }: Record<string, unknown>) =>
    compareSearch(
      parseSelection(stocks),
      performanceRanges.find((option) => option === range) ?? DEFAULT_RANGE,
    ),
  head: pageTitle('Compare'),
  component: ComparePage,
})

function ComparePage() {
  const { stocks, range = DEFAULT_RANGE } = Route.useSearch()
  const navigate = Route.useNavigate()
  const market = usePreferences((state) => state.market)
  const symbols = parseSelection(stocks)
  return (
    <div className="grid grid-cols-1 gap-4">
      <h1 className="text-2xl font-bold tracking-tight">Compare stocks</h1>
      <Comparison
        symbols={symbols}
        range={range}
        market={market}
        onSymbolsChange={(next) =>
          void navigate({ search: compareSearch(next, range), resetScroll: false })
        }
        onRangeChange={(next) =>
          void navigate({
            search: compareSearch(symbols, next),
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
