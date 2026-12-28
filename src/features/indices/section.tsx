import type { ComponentType, ReactNode } from 'react'

import { explain, type TermId } from '@/lib/glossary'
import type { MarketIndex } from '@/lib/schemas/market-data'
import { ChangingPanel } from '@/ui-lib/common/changing-panel'
import { HelpTip } from '@/ui-lib/common/help-tip'

/** A panel about one index. */
export const IndexSection = ({
  index,
  term,
  content: Content,
  ...texts
}: {
  index: MarketIndex
  title: string
  term: TermId
  errorTitle: string
  skeleton: ReactNode
  content: ComponentType<{ index: MarketIndex }>
}) => (
  <ChangingPanel
    {...texts}
    item={index}
    itemKey={({ symbol }) => symbol}
    help={<HelpTip terms={explain(term)} />}
  >
    {(shown) => <Content index={shown} />}
  </ChangingPanel>
)
