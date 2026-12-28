import { useDeferredValue, type ReactNode } from 'react'

import { cn } from '@/ui-lib/utils'

import { Panel } from './panel'
import { SectionBoundary } from './section-boundary'

/** A panel about one item. The old one stays visible until the next has loaded. */
export function ChangingPanel<Item>({
  item,
  itemKey,
  title,
  help,
  errorTitle,
  skeleton,
  children,
}: {
  item: Item
  /** Tells two items apart */
  itemKey: (item: Item) => string
  title: string
  help?: ReactNode
  errorTitle: string
  skeleton: ReactNode
  /** Has to return a component that loads its own data, not load it itself */
  children: (item: Item) => ReactNode
}) {
  const shown = useDeferredValue(item)
  const isChanging = itemKey(shown) !== itemKey(item)
  return (
    <Panel title={title} help={help}>
      <SectionBoundary errorTitle={errorTitle} skeleton={skeleton} resetKey={itemKey(shown)}>
        <div
          aria-busy={isChanging}
          className={cn('grid grid-cols-1 transition-opacity', isChanging && 'opacity-50')}
        >
          {children(shown)}
        </div>
      </SectionBoundary>
    </Panel>
  )
}
