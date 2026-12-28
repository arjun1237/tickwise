import { Trash2Icon } from 'lucide-react'
import { useState } from 'react'

import type { SavedScreen } from '@/data/storage/db'
import { deleteScreen } from '@/data/storage/screens'
import { formatCandleTime } from '@/lib/format/times'
import { explain } from '@/lib/glossary'
import { changesSince, runScreen, type Measured } from '@/lib/screener/filters'
import { describeScreen } from '@/lib/screener/words'
import { HelpTip } from '@/ui-lib/common/help-tip'
import { Panel } from '@/ui-lib/common/panel'
import { Button } from '@/ui-lib/primitives/button'
import { cn } from '@/ui-lib/utils'

import { typeTexts } from './wording'

/** The saved screens of one type in one market, with what changed since the user last looked. */
export function SavedScreens({
  saved,
  all,
  open,
  onOpen,
}: {
  saved: SavedScreen[]
  all: Measured[]
  /** The one that is shown now, if any */
  open: SavedScreen | undefined
  onOpen: (screen: SavedScreen) => void
}) {
  const [hasFailed, setFailed] = useState(false)
  return (
    <Panel title="Your screens" help={<HelpTip terms={explain('screen', 'joinedAndLeft')} />}>
      <ul className="grid gap-2 p-3 sm:grid-cols-2 xl:grid-cols-3">
        {saved.map((item) => {
          const { market, name, screen, seen } = item
          const now = runScreen(screen, all).matches.map(({ instrument }) => instrument.symbol)
          const { joined, left } = changesSince(seen.symbols, now)
          const isOpen = item === open
          const { noun } = typeTexts[screen.type]
          return (
            <li
              key={name}
              className={cn(
                'relative flex items-start gap-1 rounded-lg border p-3 hover:bg-accent',
                isOpen && 'border-primary',
              )}
            >
              <div className="grid min-w-0 flex-1 gap-0.5 text-sm">
                <button
                  type="button"
                  aria-current={isOpen || undefined}
                  onClick={() => onOpen(item)}
                  // Stretched over the card, so all of it can be clicked
                  className="truncate text-left font-medium outline-none after:absolute after:inset-0 after:rounded-lg focus-visible:after:ring-2 focus-visible:after:ring-ring"
                >
                  {name}
                </button>
                <p className="line-clamp-2 text-xs text-muted-foreground">
                  {describeScreen(screen, market)}
                </p>
                <p className="text-xs">
                  {now.length} {now.length === 1 ? `${noun} matches` : `${noun}s match`}.{' '}
                  {joined.length + left.length > 0 ? (
                    <strong className="font-semibold text-primary">
                      {[
                        joined.length > 0 && `${joined.length} joined`,
                        left.length > 0 && `${left.length} left`,
                      ]
                        .filter(Boolean)
                        .join(', ')}{' '}
                      since {formatCandleTime(seen.at, '1D', market)}
                    </strong>
                  ) : (
                    <span className="text-muted-foreground">
                      The same ones as on {formatCandleTime(seen.at, '1D', market)}
                    </span>
                  )}
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Delete screen: ${name}`}
                className="relative -mt-1 -mr-1"
                onClick={() =>
                  void deleteScreen(item).then(
                    () => setFailed(false),
                    () => setFailed(true),
                  )
                }
              >
                <Trash2Icon />
              </Button>
            </li>
          )
        })}
      </ul>
      {hasFailed && (
        <p role="alert" className="px-4 pb-3 text-xs text-destructive">
          Couldn&apos;t delete it. Try again.
        </p>
      )}
    </Panel>
  )
}
