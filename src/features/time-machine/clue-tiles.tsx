import { formatGrowth, formatRoughShare } from '@/lib/format/numbers'
import { explain } from '@/lib/glossary'
import type { Clues, Span } from '@/lib/practice/round'
import { HelpTip } from '@/ui-lib/common/help-tip'

import { cluesLayout } from './layout'
import { spanWords } from './words'

/** What was known on the day of the call. */
export function ClueTiles({ clues, span }: { clues: Clues; span: Span }) {
  const { usuallyHigher, monthMove, aboveAverage, yearPlace } = clues
  const tiles = [
    {
      name: 'How often it rose before',
      term: 'usuallyHigher',
      value: formatRoughShare(usuallyHigher),
      text: `of earlier periods of ${spanWords[span].days} ended higher`,
    },
    {
      name: 'Last month',
      value: formatGrowth(monthMove),
      text: 'change over 21 trading days',
    },
    {
      name: 'Against its average',
      term: 'sma',
      value: formatGrowth(aboveAverage),
      text: `${aboveAverage >= 0 ? 'above' : 'below'} the average close of 200 days`,
    },
    {
      name: 'Place in the past year',
      term: 'yearPlace',
      value: formatRoughShare(yearPlace),
      text: 'of the way from the low to the high',
    },
  ] as const
  return (
    <dl className={cluesLayout}>
      {tiles.map((tile) => (
        <div key={tile.name} className="rounded-lg border bg-inset px-3 py-2.5">
          <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
            {tile.name}
            {'term' in tile && <HelpTip terms={explain(tile.term)} />}
          </dt>
          <dd>
            <span className="font-mono text-lg font-semibold">{tile.value}</span>
            <span className="block text-xs text-secondary-foreground">{tile.text}</span>
          </dd>
        </div>
      ))}
    </dl>
  )
}
