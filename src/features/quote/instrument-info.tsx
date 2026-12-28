import { useInstrument } from '@/data/queries/instruments'
import { useLiveQuotes } from '@/data/queries/quotes'
import { formatValue } from '@/lib/format/numbers'
import { typeLabel } from '@/lib/market/instruments'
import { dayChange } from '@/lib/market/overview'
import { parseSymbol } from '@/lib/market/symbols'
import { Change } from '@/ui-lib/common/change'
import { SectionBoundary } from '@/ui-lib/common/section-boundary'
import { Skeleton } from '@/ui-lib/primitives/skeleton'

/** The live price, the move today and the sector or type, in one line below a name. */
export const InstrumentInfo = ({ symbol }: { symbol: string }) => (
  <SectionBoundary
    errorTitle="Couldn't load the price"
    skeleton={<Skeleton className="h-[1.25rem] w-56" />}
    resetKey={symbol}
  >
    <Info symbol={symbol} />
  </SectionBoundary>
)

function Info({ symbol }: { symbol: string }) {
  const { market } = parseSymbol(symbol)
  const instrument = useInstrument(symbol)
  const quote = useLiveQuotes([symbol])[0]!
  const kind =
    instrument && (instrument.type === 'stock' ? instrument.sector : typeLabel(instrument))
  return (
    <p className="text-sm text-muted-foreground">
      <span className="font-mono font-semibold text-foreground">
        {formatValue(quote.price, market, instrument?.type)}
      </span>{' '}
      <Change ratio={dayChange(quote)} /> today{kind && ` · ${kind}`}
    </p>
  )
}
