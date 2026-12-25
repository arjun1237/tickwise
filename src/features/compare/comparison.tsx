import { useDeferredValue, useMemo, useState, type ReactNode } from 'react'

import { useAllStocks } from '@/data/queries/stocks'
import {
  assignSlots,
  formatSelection,
  keepOneMarket,
  parseSelection,
  type Slots,
} from '@/lib/market/comparison'
import type { PerformanceRange } from '@/lib/market/performance'
import type { Market, Stock } from '@/lib/schemas/market-data'
import { SectionBoundary } from '@/ui-lib/common/section-boundary'
import { cn } from '@/ui-lib/utils'

import { BattlePanel } from './battle-panel'
import type { ComparedStock } from './compared'
import { PerformancePanel } from './performance-panel'
import { Picker, PickerSkeleton } from './picker'
import { SectorValuationPanel } from './sector-valuation'
import { SideBySide } from './side-by-side'

interface ComparisonProps {
  /** Symbols from the address. Some may not be covered. */
  symbols: string[]
  range: PerformanceRange
  /** Whether the performance includes dividends */
  withDividends: boolean
  /** The two symbols of the battle. Empty for the first two stocks. */
  battle: string[]
  onSymbolsChange: (symbols: string[]) => void
  onRangeChange: (range: PerformanceRange) => void
  onDividendsChange: (withDividends: boolean) => void
  onBattleChange: (pair: string[]) => void
  /** For the examples, before there is a stock */
  market: Market
  /** The search box that adds a stock. Any market will do for the first one. */
  search: (exclude: string[], add: (symbol: string) => void, onlyMarket?: Market) => ReactNode
}

/** Up to five stocks of one market: how they did, their figures and what they cost. */
export function Comparison(props: ComparisonProps) {
  return (
    <SectionBoundary errorTitle="Couldn't load the stocks" skeleton={<PickerSkeleton />}>
      <ComparisonContent {...props} />
    </SectionBoundary>
  )
}

function ComparisonContent({ symbols, ...props }: ComparisonProps) {
  const stocks = useAllStocks()
  const isCovered = (symbol: string) => stocks.some((stock) => stock.symbol === symbol)
  const { kept: covered, others } = keepOneMarket(symbols.filter(isCovered))

  // Kept outside the address, as they only have to last while stocks come and go
  const [savedSlots, setSlots] = useState<Slots>([])
  const slots = assignSlots(savedSlots, covered)
  if (slots !== savedSlots) setSlots(slots)

  return (
    <ComparisonSections
      {...props}
      selection={formatSelection(covered)}
      unknown={symbols.filter((symbol) => !isCovered(symbol))}
      otherMarket={others}
      stocks={stocks}
      slots={slots}
    />
  )
}

function ComparisonSections({
  selection,
  unknown,
  otherMarket,
  stocks,
  slots,
  range,
  withDividends,
  battle,
  market,
  onSymbolsChange,
  onRangeChange,
  onDividendsChange,
  onBattleChange,
  search,
}: Omit<ComparisonProps, 'symbols'> & {
  /** Covered symbols as one text, which stays the same between renders */
  selection: string
  unknown: string[]
  otherMarket: string[]
  stocks: Stock[]
  slots: Slots
}) {
  const chosen = parseSelection(selection)
  const compared = useMemo(
    () =>
      parseSelection(selection).map((symbol): ComparedStock => ({
        stock: stocks.find((stock) => stock.symbol === symbol)!,
        slot: slots.indexOf(symbol),
      })),
    [selection, slots, stocks],
  )

  // Deferred, so the old comparison stays visible until the figures of a new stock have loaded
  const shown = useDeferredValue(compared)
  const shownRange = useDeferredValue(range)
  const showsDividends = useDeferredValue(withDividends)
  const isChanging = shown !== compared

  return (
    <div className="grid grid-cols-1 gap-4">
      <Picker
        compared={compared}
        unknown={unknown}
        otherMarket={otherMarket}
        market={market}
        stocks={stocks}
        onChange={onSymbolsChange}
        search={search(
          chosen,
          (symbol) => onSymbolsChange([...chosen, symbol]),
          compared[0]?.stock.market,
        )}
      />
      {compared.length > 0 && shown.length > 0 && (
        <div
          aria-busy={isChanging}
          className={cn('grid grid-cols-1 gap-4 transition-opacity', isChanging && 'opacity-50')}
        >
          <PerformancePanel
            compared={shown}
            range={range}
            shownRange={shownRange}
            onRangeChange={onRangeChange}
            withDividends={withDividends}
            showsDividends={showsDividends}
            onDividendsChange={onDividendsChange}
          />
          <BattlePanel compared={shown} wanted={battle} onPairChange={onBattleChange} />
          <SideBySide compared={shown} />
          <SectorValuationPanel compared={shown} />
        </div>
      )}
    </div>
  )
}
