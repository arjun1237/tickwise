import { useCompanies } from '@/data/queries/ratios'
import { formatRatio, formatRoughShare } from '@/lib/format/numbers'
import { explain } from '@/lib/glossary'
import type { Stock } from '@/lib/schemas/market-data'
import { valueAgainstSector, type SectorValuation } from '@/lib/valuation/peers'
import { usePreferences, type Level } from '@/stores/preferences'
import { HelpTip } from '@/ui-lib/common/help-tip'
import { Panel } from '@/ui-lib/common/panel'
import { SectionBoundary } from '@/ui-lib/common/section-boundary'
import { Skeleton } from '@/ui-lib/primitives/skeleton'

import { slotColour, type ComparedStock } from './compared'
import { InstrumentLink } from './compared-link'

// In rem, because Pro mode shrinks spacing but not text
const rowHeight: Record<Level, string> = {
  beginner: 'min-h-[9.25rem] sm:min-h-[4.5rem]',
  pro: 'min-h-[5rem] sm:min-h-[3rem]',
}
const list = 'grid grid-cols-1 divide-y px-4'
const place = { IN: 'India', US: 'the US' }

/** Whether each stock costs more or less than is usual in its own sector and market. */
export function SectorValuationPanel({ compared }: { compared: ComparedStock[] }) {
  return (
    <Panel
      title="Price against the sector"
      note="P/E beside the middle one of the sector"
      help={<HelpTip terms={explain('valuation', 'pe', 'median')} />}
    >
      <SectionBoundary
        errorTitle="Couldn't load the sector figures"
        skeleton={<ValuationSkeleton count={compared.length} />}
        resetKey={compared[0]?.instrument.market}
      >
        <Valuations compared={compared} />
      </SectionBoundary>
    </Panel>
  )
}

function ValuationSkeleton({ count }: { count: number }) {
  const level = usePreferences((state) => state.level)
  return (
    <div className={list}>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className={`grid py-3 ${rowHeight[level]}`}>
          <Skeleton />
        </div>
      ))}
    </div>
  )
}

/** The bars never stretch a small difference over the whole width. */
const SMALLEST_SCALE = 0.25

function Valuations({ compared }: { compared: ComparedStock[] }) {
  const level = usePreferences((state) => state.level)
  const companies = useCompanies(compared[0]!.instrument.market)
  const results = compared.map((item) => {
    const company = companies.find(({ symbol }) => symbol === item.instrument.symbol)
    return { item, result: company ? valueAgainstSector(company, companies) : 'few-peers' } as const
  })
  const scale = Math.max(
    SMALLEST_SCALE,
    ...results.map(({ result }) => (typeof result === 'string' ? 0 : Math.abs(result.premium))),
  )
  return (
    <ul className={list}>
      {results.map(({ item, result }) => (
        <li
          key={item.instrument.symbol}
          className={`grid grid-cols-1 content-center gap-x-6 gap-y-1.5 py-3 text-sm sm:grid-cols-[8.5rem_minmax(0,1fr)_minmax(0,1.4fr)] sm:items-center ${rowHeight[level]}`}
        >
          <InstrumentLink compared={item} />
          {typeof result === 'string' ? (
            <p className="text-muted-foreground sm:col-span-2">
              {missing(result, item.instrument)}
            </p>
          ) : (
            <>
              <PremiumBar premium={result.premium} scale={scale} slot={item.slot} />
              <div>
                <p>
                  <strong className="font-semibold">{priceWords(result)}</strong>{' '}
                  <span className="text-xs text-muted-foreground">
                    P/E <span className="font-mono">{formatRatio(result.priceToEarnings)}</span>,
                    sector{' '}
                    <span className="font-mono">{formatRatio(result.sectorPriceToEarnings)}</span>
                  </span>
                </p>
                {level === 'beginner' && result.returns && (
                  <p className="text-xs text-secondary-foreground">{explainPrice(result)}</p>
                )}
              </div>
            </>
          )}
        </li>
      ))}
    </ul>
  )
}

/** To the left of the middle for less than the sector, to the right for more. */
function PremiumBar({ premium, scale, slot }: { premium: number; scale: number; slot: number }) {
  const width = `${(Math.abs(premium) / scale) * 50}%`
  return (
    <div aria-hidden className="relative h-4 rounded-sm bg-inset">
      <span
        className={`absolute inset-y-1 ${premium < 0 ? 'right-1/2 rounded-l-sm' : 'left-1/2 rounded-r-sm'}`}
        style={{ width, background: slotColour(slot) }}
      />
      <span className="absolute inset-y-0 left-1/2 w-px bg-muted-foreground" />
    </div>
  )
}

const missing = (reason: 'loss' | 'few-peers', { name, sector, market }: Stock) =>
  reason === 'loss'
    ? `${name} made a loss, so it has no P/E to compare.`
    : `Tickwise covers too few ${sector} companies in ${place[market]} to compare with.`

const priceWords = ({ price, premium }: SectorValuation) =>
  price === 'near'
    ? 'Costs about the same as its sector'
    : `Costs ${formatRoughShare(Math.abs(premium))} ${price === 'above' ? 'more' : 'less'} than its sector`

/** Puts the price beside what the company earns on its money, as one alone misleads. */
function explainPrice({ price, returns }: SectorValuation) {
  const earns = {
    above: "earns more on owners' money than usual there",
    below: "earns less on owners' money than usual there",
    near: "earns about as much on owners' money as usual there",
  }[returns!]
  if (price === 'below') {
    return returns === 'below'
      ? `It also ${earns}, which can be a reason for the lower price.`
      : `Yet it ${earns}. Find out what investors are worried about.`
  }
  if (price === 'above') {
    return returns === 'above'
      ? `It also ${earns}, which can be a reason for the higher price.`
      : `Yet it ${earns}. Investors may be counting on growth.`
  }
  return `It ${earns}.`
}
