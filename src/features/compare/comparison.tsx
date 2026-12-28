import { useDeferredValue, useMemo, useState, type ReactNode } from 'react'

import { useComparable } from '@/data/queries/instruments'
import {
  assignSlots,
  formatSelection,
  parseSelection,
  sortSelection,
  type Comparable,
  type ComparedType,
  type Selection,
  type Slots,
} from '@/lib/market/comparison'
import type { PerformanceRange } from '@/lib/market/performance'
import type { Market } from '@/lib/schemas/market-data'
import { SectionBoundary } from '@/ui-lib/common/section-boundary'
import { cn } from '@/ui-lib/utils'

import { BattlePanel } from './battle-panel'
import { areEtfs, areStocks, areTrusts, type Compared } from './compared'
import { EtfFiguresPanel } from './etf-figures'
import { OverlapPanel } from './overlap-panel'
import { PerformancePanel } from './performance-panel'
import { Picker, PickerSkeleton } from './picker'
import { SectorValuationPanel } from './sector-valuation'
import { SideBySide } from './side-by-side'
import { TrustPayoutsPanel } from './trust-payouts'

interface ComparisonProps {
  /** Symbols from the address. Some may not be covered. */
  symbols: string[]
  range: PerformanceRange
  /** Whether the performance includes dividends or payouts. Left out for what is usual. */
  withDividends: boolean | undefined
  /** The two symbols of the battle, or of the overlap for ETFs. Empty for the first two. */
  pair: string[]
  onSymbolsChange: (symbols: string[]) => void
  onRangeChange: (range: PerformanceRange) => void
  onDividendsChange: (withDividends: boolean | undefined) => void
  onPairChange: (pair: string[]) => void
  /** For the examples, before there is anything to compare */
  market: Market
  /** The search box that adds one. Anything will do for the first, which then sets the rest. */
  search: (
    exclude: string[],
    add: (symbol: string) => void,
    only?: { market: Market; type: ComparedType },
  ) => ReactNode
}

/**
 * A trust pays out most of what it earns, so its price alone says little. For ETFs, there is no
 * data on what they pay out, whatever an address asks for.
 */
const includesDividends = (compared: Compared[], wanted: boolean | undefined) =>
  !areEtfs(compared) && (wanted ?? areTrusts(compared))

/** Up to five stocks, ETFs or trusts of one market: how they did, and their figures. */
export function Comparison(props: ComparisonProps) {
  return (
    <SectionBoundary errorTitle="Couldn't load the list" skeleton={<PickerSkeleton />}>
      <ComparisonContent {...props} />
    </SectionBoundary>
  )
}

function ComparisonContent({ symbols, ...props }: ComparisonProps) {
  const all = useComparable()
  const { kept, ...leftOut } = sortSelection(symbols, all)

  // Kept outside the address, as they only have to last while others come and go
  const [savedSlots, setSlots] = useState<Slots>([])
  const slots = assignSlots(savedSlots, kept)
  if (slots !== savedSlots) setSlots(slots)

  return (
    <ComparisonSections
      {...props}
      selection={formatSelection(kept)}
      leftOut={leftOut}
      all={all}
      slots={slots}
    />
  )
}

function ComparisonSections({
  selection,
  leftOut,
  all,
  slots,
  range,
  withDividends,
  pair,
  market,
  onSymbolsChange,
  onRangeChange,
  onDividendsChange,
  onPairChange,
  search,
}: Omit<ComparisonProps, 'symbols'> & {
  /** Covered symbols as one text, which stays the same between renders */
  selection: string
  leftOut: Omit<Selection, 'kept'>
  all: Comparable[]
  slots: Slots
}) {
  const chosen = parseSelection(selection)
  const compared = useMemo(
    () =>
      parseSelection(selection).map((symbol): Compared => ({
        instrument: all.find((instrument) => instrument.symbol === symbol)!,
        slot: slots.indexOf(symbol),
      })),
    [all, selection, slots],
  )

  // Deferred, so the old comparison stays visible until the figures of a new one have loaded
  const shown = useDeferredValue(compared)
  const shownRange = useDeferredValue(range)
  const showsDividends = useDeferredValue(withDividends)
  const isChanging = shown !== compared
  const first = compared[0]?.instrument

  return (
    <div className="grid grid-cols-1 gap-4">
      <Picker
        compared={compared}
        leftOut={leftOut}
        market={market}
        all={all}
        onChange={onSymbolsChange}
        search={search(chosen, (symbol) => onSymbolsChange([...chosen, symbol]), first)}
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
            withDividends={includesDividends(compared, withDividends)}
            showsDividends={includesDividends(shown, showsDividends)}
            onDividendsChange={(isWanted) =>
              onDividendsChange(
                isWanted === includesDividends(compared, undefined) ? undefined : isWanted,
              )
            }
          />
          {areStocks(shown) && (
            <>
              <BattlePanel compared={shown} wanted={pair} onPairChange={onPairChange} />
              <SideBySide compared={shown} />
              <SectorValuationPanel compared={shown} />
            </>
          )}
          {areEtfs(shown) && (
            <>
              <EtfFiguresPanel compared={shown} />
              <OverlapPanel compared={shown} wanted={pair} onPairChange={onPairChange} />
            </>
          )}
          {areTrusts(shown) && <TrustPayoutsPanel compared={shown} />}
        </div>
      )}
    </div>
  )
}
