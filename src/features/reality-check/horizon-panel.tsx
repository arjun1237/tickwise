import { useDeferredValue, type ReactNode } from 'react'

import { explain, type TermId } from '@/lib/glossary'
import type { Horizon } from '@/lib/schemas/chart'
import { useChartStore } from '@/stores/chart'
import { HelpTip } from '@/ui-lib/common/help-tip'
import { Panel } from '@/ui-lib/common/panel'
import { SectionBoundary } from '@/ui-lib/common/section-boundary'
import { cn } from '@/ui-lib/utils'

const labels: Record<Horizon, string> = { day: 'Day', month: 'Month', year: 'Year' }

/** A panel about one stock and the chosen horizon, with its own loading and error state. */
export function HorizonPanel({
  title,
  term,
  errorTitle,
  skeleton,
  symbol,
  children,
}: {
  title: string
  term: TermId
  errorTitle: string
  skeleton: ReactNode
  symbol: string
  children: (symbol: string, horizon: Horizon) => ReactNode
}) {
  const horizon = useChartStore((state) => state.horizon)
  // Deferred, so the old figures stay visible until the new candles have loaded
  const shownSymbol = useDeferredValue(symbol)
  const shownHorizon = useDeferredValue(horizon)
  const isChanging = shownSymbol !== symbol || shownHorizon !== horizon
  return (
    <Panel title={`${title} · ${labels[shownHorizon]}`} help={<HelpTip terms={explain(term)} />}>
      <SectionBoundary
        errorTitle={errorTitle}
        skeleton={skeleton}
        resetKey={`${shownSymbol} ${shownHorizon}`}
      >
        <div
          aria-busy={isChanging}
          className={cn('flex grow flex-col transition-opacity', isChanging && 'opacity-50')}
        >
          {children(shownSymbol, shownHorizon)}
        </div>
      </SectionBoundary>
    </Panel>
  )
}
