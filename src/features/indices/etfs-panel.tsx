import { Link } from '@tanstack/react-router'

import { useEtfFacts } from '@/data/queries/etf'
import { useEtfs } from '@/data/queries/instruments'
import { useLiveQuotes } from '@/data/queries/quotes'
import { formatFee, formatPrice } from '@/lib/format/numbers'
import { explain } from '@/lib/glossary'
import { formatSelection, MOST_COMPARED } from '@/lib/market/comparison'
import { trackersOf } from '@/lib/market/etf-contents'
import { dayChange } from '@/lib/market/overview'
import type { MarketIndex } from '@/lib/schemas/market-data'
import { Change } from '@/ui-lib/common/change'
import { HelpTip } from '@/ui-lib/common/help-tip'
import { Button } from '@/ui-lib/primitives/button'
import { Skeleton } from '@/ui-lib/primitives/skeleton'

import { IndexSection } from './section'

const cell = 'px-3 text-right whitespace-nowrap'

/** The funds that copy an index, as nobody can buy the index itself. */
export const IndexEtfsPanel = ({ index }: { index: MarketIndex }) => (
  <IndexSection
    index={index}
    title="ETFs that follow it"
    term="etf"
    errorTitle="Couldn't load the ETFs"
    skeleton={
      <div className="grid gap-4 p-4">
        <Skeleton className="h-10 sm:h-5" />
        <Skeleton className="h-34" />
      </div>
    }
    content={Etfs}
  />
)

type Tracker = ReturnType<typeof trackersOf>[number]

function Etfs({ index }: { index: MarketIndex }) {
  const { symbol, name, market } = index
  const etfs = useEtfs(market)
  const trackers = trackersOf(symbol, etfs, useEtfFacts(market))
  if (trackers.length === 0) {
    return (
      <p className="p-4 text-sm text-secondary-foreground">
        Tickwise covers no ETF that follows the {name} yet.
      </p>
    )
  }
  return <EtfTable index={index} trackers={trackers} />
}

function EtfTable({
  index: { name, market },
  trackers,
}: {
  index: MarketIndex
  /** At least one */
  trackers: Tracker[]
}) {
  const symbols = trackers.map(({ etf }) => etf.symbol)
  const quotes = useLiveQuotes(symbols)
  return (
    <>
      <p className="p-4 text-sm text-secondary-foreground">
        You can&apos;t buy the {name} itself. These funds copy it, and you can buy them like a
        share.
        {trackers.length > 1 && ' They hold the same companies, so the fee is what differs most.'}
      </p>
      <table aria-label={`ETFs that follow the ${name}`} className="w-full border-t text-sm">
        <thead className="text-xs text-muted-foreground">
          <tr className="h-10 border-b [&_th]:font-medium">
            <th scope="col" className="pr-2 pl-4 text-left">
              ETF
            </th>
            <th scope="col" className={cell}>
              <span className="inline-flex items-center gap-1">
                Yearly fee
                <HelpTip terms={explain('fundFee')} />
              </span>
            </th>
            <th scope="col" className={`${cell} pr-4`}>
              Price and today
            </th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {trackers.map(({ etf, yearlyFee }, i) => (
            <tr key={etf.symbol} className="h-12 hover:bg-accent">
              <th scope="row" className="py-1.5 pr-2 pl-4 text-left font-medium">
                <Link
                  to="/etfs/$etf"
                  params={{ etf: etf.symbol }}
                  className="outline-none hover:underline focus-visible:underline"
                >
                  {etf.name}
                </Link>
              </th>
              <td className={`${cell} font-mono`}>{formatFee(yearlyFee)}</td>
              <td className={`${cell} pr-4`}>
                <span className="block font-mono">{formatPrice(quotes[i]!.price, market)}</span>
                <Change ratio={dayChange(quotes[i]!)} className="text-xs" />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {trackers.length > 1 && (
        <div className="border-t px-4 py-2.5">
          <Button asChild variant="outline" size="sm">
            <Link
              to="/compare"
              search={{ stocks: formatSelection(symbols.slice(0, MOST_COMPARED)) }}
            >
              Compare these ETFs
            </Link>
          </Button>
        </div>
      )}
    </>
  )
}
