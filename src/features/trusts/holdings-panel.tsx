import type { ReactNode } from 'react'

import { useTrustProfile } from '@/data/queries/trust'
import { formatShare } from '@/lib/format/numbers'
import { formatDate } from '@/lib/format/times'
import { explain } from '@/lib/glossary'
import { holdingWords } from '@/lib/market/instruments'
import type { Trust } from '@/lib/schemas/market-data'
import { usePreferences, type Level } from '@/stores/preferences'
import { ChangingPanel } from '@/ui-lib/common/changing-panel'
import { HelpTip } from '@/ui-lib/common/help-tip'
import { Skeleton } from '@/ui-lib/primitives/skeleton'

/** What a REIT or an InvIT earns its money with. */
export const HoldingsPanel = ({ trust }: { trust: Trust }) => (
  <ChangingPanel
    item={trust}
    itemKey={({ symbol }) => symbol}
    title="What it owns"
    help={<HelpTip terms={explain(trust.kind)} />}
    errorTitle="Couldn't load what it owns"
    skeleton={<HoldingsSkeleton />}
  >
    {(shown) => <Holdings trust={shown} />}
  </ChangingPanel>
)

const skeletonHeight: Record<Level, string> = {
  beginner: 'h-[17.25rem] sm:h-36',
  pro: 'h-[16.75rem] sm:h-[8.6875rem]',
}

function HoldingsSkeleton() {
  const level = usePreferences((state) => state.level)
  return (
    <div className="p-4">
      <Skeleton className={skeletonHeight[level]} />
    </div>
  )
}

const points: Record<Trust['kind'], string[]> = {
  reit: [
    'It earns rent. When contracts end, the next rent can be higher or lower.',
    'It borrows to buy buildings, so rising interest rates can shrink the payouts.',
  ],
  invit: [
    'It earns fees or tolls, often under contracts that run for many years.',
    'Some of these rights end on a fixed date, and with them the income. So its price can fall slowly over the years while it pays out a lot.',
  ],
}

function Holdings({ trust: { symbol, kind } }: { trust: Trust }) {
  const { owns, description, occupancy } = useTrustProfile(symbol)
  return (
    <div className="grid grid-cols-1 gap-4 p-4 text-sm">
      <div className="flex flex-wrap items-start justify-between gap-x-10 gap-y-3">
        <div className="grid max-w-2xl gap-1">
          {owns && <p className="text-xl font-semibold">{holdingWords[owns]}</p>}
          <p className="text-secondary-foreground">{description}.</p>
        </div>
        {occupancy && (
          <Fact name="Space that is let" help={<HelpTip terms={explain('occupancy')} />}>
            <span className="font-mono">{formatShare(occupancy.share)}</span>
            <span className="text-xs font-normal text-muted-foreground">
              {' '}
              on {formatDate(Date.parse(occupancy.from))}
            </span>
          </Fact>
        )}
      </div>
      <ul className="grid list-disc gap-1 pl-4 text-secondary-foreground marker:text-muted-foreground">
        {points[kind].map((point) => (
          <li key={point}>{point}</li>
        ))}
      </ul>
      <p className="text-xs text-muted-foreground">
        What it owns{occupancy && ' and how much of it is let'} is real, looked up in December 2026.
      </p>
    </div>
  )
}

const Fact = ({ name, help, children }: { name: string; help: ReactNode; children: ReactNode }) => (
  <dl>
    <dt className="flex items-center gap-1 text-xs text-muted-foreground">
      {name}
      {help}
    </dt>
    <dd className="text-lg font-semibold">{children}</dd>
  </dl>
)
