import { createFileRoute } from '@tanstack/react-router'

import { pageTitle } from '@/app/page-title'
import { Comparison } from '@/features/compare'
import { InstrumentSearch } from '@/features/search'
import { choosePair, comparedTypes, formatSelection, parseSelection } from '@/lib/market/comparison'
import { performanceRanges, type PerformanceRange } from '@/lib/market/performance'
import { usePreferences } from '@/stores/preferences'

const DEFAULT_RANGE: PerformanceRange = '1Y'
const labels = { stock: 'Add a stock', etf: 'Add an ETF' }

interface CompareSearch {
  /** Such as `NSE:TCS,NSE:INFY`. ETFs too: the name is older than they are, and links use it. */
  stocks?: string
  /** Left out for the usual one */
  range?: PerformanceRange
  /** The two of the battle, or of the overlap for ETFs. Left out for the first two. */
  battle?: string
  /** Only there when dividends count */
  dividends?: true
}

interface Comparing {
  symbols: string[]
  range: PerformanceRange
  battle: string[]
  withDividends: boolean
}

function compareSearch({ symbols, range, battle, withDividends }: Comparing): CompareSearch {
  const pair = formatSelection(choosePair(battle, symbols) ?? [])
  return {
    stocks: formatSelection(symbols) || undefined,
    range: range === DEFAULT_RANGE ? undefined : range,
    battle: pair === formatSelection(symbols.slice(0, 2)) ? undefined : pair || undefined,
    dividends: withDividends || undefined,
  }
}

// The address holds the whole comparison, so it can be shared as a link
export const Route = createFileRoute('/compare')({
  validateSearch: ({ stocks, range, battle, dividends }: Record<string, unknown>) =>
    compareSearch({
      symbols: parseSelection(stocks),
      range: performanceRanges.find((option) => option === range) ?? DEFAULT_RANGE,
      battle: parseSelection(battle),
      withDividends: dividends === true,
    }),
  head: pageTitle('Compare'),
  component: ComparePage,
})

function ComparePage() {
  const { stocks, range = DEFAULT_RANGE, battle, dividends = false } = Route.useSearch()
  const navigate = Route.useNavigate()
  const market = usePreferences((state) => state.market)
  const shown: Comparing = {
    symbols: parseSelection(stocks),
    range,
    battle: parseSelection(battle),
    withDividends: dividends,
  }
  /** Other stocks or ETFs are a new step for the back button, other settings aren't. */
  const show = (changes: Partial<Comparing>) =>
    void navigate({
      search: compareSearch({ ...shown, ...changes }),
      resetScroll: false,
      replace: !changes.symbols,
    })
  return (
    <div className="grid grid-cols-1 gap-4">
      <h1 className="text-2xl font-bold tracking-tight">Compare</h1>
      <Comparison
        symbols={shown.symbols}
        range={shown.range}
        withDividends={shown.withDividends}
        pair={shown.battle}
        market={market}
        onSymbolsChange={(symbols) => show({ symbols })}
        onRangeChange={(next) => show({ range: next })}
        onDividendsChange={(withDividends) => show({ withDividends })}
        onPairChange={(pair) => show({ battle: pair })}
        search={(exclude, add, only) => (
          <InstrumentSearch
            label={only ? labels[only.type] : 'Add a stock or an ETF'}
            types={only ? [only.type] : [...comparedTypes]}
            className="w-full sm:w-96"
            market={market}
            exclude={exclude}
            onlyMarket={only?.market}
            onSelect={add}
          />
        )}
      />
    </div>
  )
}
