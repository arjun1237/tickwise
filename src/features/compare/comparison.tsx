import { useDeferredValue, useMemo, useState, type ReactNode } from 'react'

import { useAllStocks } from '@/data/queries/stocks'
import { assignSlots, formatSelection, parseSelection, type Slots } from '@/lib/market/comparison'
import type { PerformanceRange } from '@/lib/market/performance'
import type { Stock } from '@/lib/schemas/market-data'
import { SectionBoundary } from '@/ui-lib/common/section-boundary'
import { cn } from '@/ui-lib/utils'

import type { ComparedStock } from './compared'
import { PerformancePanel } from './performance-panel'
import { Picker, PickerSkeleton } from './picker'
import { SectorValuationPanel } from './sector-valuation'
import { SideBySide } from './side-by-side'

interface ComparisonProps {
  /** Symbols from the address. Some may not be covered. */
  symbols: string[]
  range: PerformanceRange
  onSymbolsChange: (symbols: string[]) => void
  onRangeChange: (range: PerformanceRange) => void
  /** The search box that adds a stock */
  search: (exclude: string[], add: (symbol: string) => void) => ReactNode
}

/** Up to five stocks from both markets: how they did, their figures and what they cost. */
export function Comparison(props: ComparisonProps) {
  return (
    <SectionBoundary errorTitle="Couldn't load the stocks" skeleton={<PickerSkeleton />}>
      <ComparisonContent {...props} />
    </SectionBoundary>
  )
}

function ComparisonContent({ symbols, ...props }: ComparisonProps) {
  const stocks = useAllStocks()
  const covered = symbols.filter((symbol) => stocks.some((stock) => stock.symbol === symbol))

  // Kept outside the address, as they only have to last while stocks come and go
  const [savedSlots, setSlots] = useState<Slots>([])
  const slots = assignSlots(savedSlots, covered)
  if (slots !== savedSlots) setSlots(slots)

  return (
    <ComparisonSections
      {...props}
      selection={formatSelection(covered)}
      unknown={symbols.filter((symbol) => !covered.includes(symbol))}
      stocks={stocks}
      slots={slots}
    />
  )
}

function ComparisonSections({
  selection,
  unknown,
  stocks,
  slots,
  range,
  onSymbolsChange,
  onRangeChange,
  search,
}: Omit<ComparisonProps, 'symbols'> & {
  /** Covered symbols as one text, which stays the same between renders */
  selection: string
  unknown: string[]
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
  const isChanging = shown !== compared

  return (
    <div className="grid grid-cols-1 gap-4">
      <Picker
        compared={compared}
        unknown={unknown}
        stocks={stocks}
        onChange={onSymbolsChange}
        search={search(chosen, (symbol) => onSymbolsChange([...chosen, symbol]))}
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
          />
          <SideBySide compared={shown} />
          <SectorValuationPanel compared={shown} />
        </div>
      )}
    </div>
  )
}
