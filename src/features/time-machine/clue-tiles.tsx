import { formatGrowth, formatRoughShare } from '@/lib/format/numbers'
import { explain } from '@/lib/glossary'
import type { Clues, Span } from '@/lib/practice/round'
import { usePreferences } from '@/stores/preferences'
import { HelpTip } from '@/ui-lib/common/help-tip'

import { cluesLayout } from './layout'
import { spanWords } from './words'

/** What was known on the day of the call. */
export function ClueTiles({ clues, span }: { clues: Clues; span: Span }) {
  const level = usePreferences((state) => state.level)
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
    <div className="grid gap-2">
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
      {level === 'beginner' && (
        <p className="text-xs text-secondary-foreground">
          <strong className="font-semibold text-primary">Tip:</strong> start from how often it rose
          before. The other clues are what people usually look at, but none of them says what comes
          next.
        </p>
      )}
    </div>
  )
}
