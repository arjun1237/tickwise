import { useDeferredValue, type ComponentType, type ReactNode } from 'react'

import type { TermId } from '@/lib/glossary'
import { explain } from '@/lib/glossary'
import type { MarketIndex } from '@/lib/schemas/market-data'
import { HelpTip } from '@/ui-lib/common/help-tip'
import { Panel } from '@/ui-lib/common/panel'
import { SectionBoundary } from '@/ui-lib/common/section-boundary'
import { cn } from '@/ui-lib/utils'

/** A panel about one index. The old one stays visible until the next has loaded. */
export function IndexSection({
  index,
  title,
  term,
  errorTitle,
  skeleton,
  content: Content,
}: {
  index: MarketIndex
  title: string
  term: TermId
  errorTitle: string
  skeleton: ReactNode
  content: ComponentType<{ index: MarketIndex }>
}) {
  const shown = useDeferredValue(index)
  const isChanging = shown.symbol !== index.symbol
  return (
    <Panel title={title} help={<HelpTip terms={explain(term)} />}>
      <SectionBoundary errorTitle={errorTitle} skeleton={skeleton} resetKey={shown.symbol}>
        <div
          aria-busy={isChanging}
          className={cn('grid grid-cols-1 transition-opacity', isChanging && 'opacity-50')}
        >
          <Content index={shown} />
        </div>
      </SectionBoundary>
    </Panel>
  )
}
