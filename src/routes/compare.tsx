import { createFileRoute } from '@tanstack/react-router'

import { pageTitle } from '@/app/page-title'
import { Comparison } from '@/features/compare'
import { InstrumentSearch } from '@/features/search'
import {
  choosePair,
  comparedTypes,
  formatSelection,
  parseSelection,
  type ComparedType,
} from '@/lib/market/comparison'
import { performanceRanges, type PerformanceRange } from '@/lib/market/performance'
import type { Market } from '@/lib/schemas/market-data'
import { usePreferences } from '@/stores/preferences'

const DEFAULT_RANGE: PerformanceRange = '1Y'
/** The first one can be anything, and sets the rest. */
function searchLabel(only?: { market: Market; type: ComparedType }) {
  switch (only?.type) {
    case 'stock':
      return 'Add a stock'
    case 'etf':
      return 'Add an ETF'
    case 'trust':
      // The US has no InvITs
      return only.market === 'US' ? 'Add a REIT' : 'Add a REIT or an InvIT'
    default:
      return 'Add a stock, an ETF or a REIT'
  }
}

interface CompareSearch {
  /** Such as `NSE:TCS,NSE:INFY`. ETFs and trusts too: the name is older, and links use it. */
  stocks?: string
  /** Left out for the usual one */
  range?: PerformanceRange
  /** The two of the battle, or of the overlap for ETFs. Left out for the first two. */
  battle?: string
  /** Whether dividends or payouts count. Left out for what is usual for the type. */
  dividends?: boolean
}

interface Comparing {
  symbols: string[]
  range: PerformanceRange
  battle: string[]
  withDividends: boolean | undefined
}

function compareSearch({ symbols, range, battle, withDividends }: Comparing): CompareSearch {
  const pair = formatSelection(choosePair(battle, symbols) ?? [])
  return {
    stocks: formatSelection(symbols) || undefined,
    range: range === DEFAULT_RANGE ? undefined : range,
    battle: pair === formatSelection(symbols.slice(0, 2)) ? undefined : pair || undefined,
    dividends: withDividends,
  }
}

// The address holds the whole comparison, so it can be shared as a link
export const Route = createFileRoute('/compare')({
  validateSearch: ({ stocks, range, battle, dividends }: Record<string, unknown>) =>
    compareSearch({
      symbols: parseSelection(stocks),
      range: performanceRanges.find((option) => option === range) ?? DEFAULT_RANGE,
      battle: parseSelection(battle),
      withDividends: typeof dividends === 'boolean' ? dividends : undefined,
    }),
  head: pageTitle('Compare'),
  component: ComparePage,
})

function ComparePage() {
  const { stocks, range = DEFAULT_RANGE, battle, dividends } = Route.useSearch()
  const navigate = Route.useNavigate()
  const market = usePreferences((state) => state.market)
  const shown: Comparing = {
    symbols: parseSelection(stocks),
    range,
    battle: parseSelection(battle),
    withDividends: dividends,
  }
  /** Something else to compare is a new step for the back button, other settings aren't. */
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
            label={searchLabel(only)}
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
