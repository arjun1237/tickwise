import { PencilIcon } from 'lucide-react'
import { useState } from 'react'

import { updateWatched } from '@/data/storage/watchlist'
import type { CoveredInstrument } from '@/lib/market/instruments'
import type { Market } from '@/lib/schemas/market-data'
import { cn } from '@/ui-lib/utils'

const LONGEST = 120
const examplePrice: Record<Market, string> = { IN: '₹1,400', US: '$150' }

/** Why the user watches something, in their own words. Click it to change it. */
export function Reason({
  instrument,
  note,
}: {
  instrument: CoveredInstrument
  note: string | undefined
}) {
  const [isEditing, setEditing] = useState(false)
  const [hasFailed, setFailed] = useState(false)

  const save = async (text: string) => {
    setEditing(false)
    try {
      await updateWatched(instrument.symbol, { note: text.trim() || undefined })
      setFailed(false)
    } catch {
      setFailed(true)
    }
  }

  if (isEditing) {
    return (
      <input
        autoFocus
        aria-label={`Why you watch ${instrument.name}`}
        defaultValue={note}
        maxLength={LONGEST}
        placeholder={
          instrument.type === 'index'
            ? 'To see how the whole market is doing'
            : `Waiting for a price below ${examplePrice[instrument.market]}`
        }
        onBlur={({ target }) => void save(target.value)}
        onKeyDown={({ key, currentTarget }) => {
          if (key === 'Enter') currentTarget.blur()
          if (key === 'Escape') setEditing(false)
        }}
        className="h-6 w-full min-w-0 rounded border bg-card px-1.5 text-base font-normal outline-none focus-visible:border-ring sm:text-xs"
      />
    )
  }
  return (
    <button
      type="button"
      onClick={() => setEditing(true)}
      aria-label={
        note
          ? `Change your note on ${instrument.name}: ${note}`
          : `Why are you watching ${instrument.name}?`
      }
      title={note}
      className={cn(
        'flex h-6 max-w-full items-center gap-1 justify-self-start rounded text-xs font-normal text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring',
        // Only on the row in use, as the same question on every row is clutter. Always there on
        // touch screens, which can't point at a row.
        !note &&
          !hasFailed &&
          'group-hover:opacity-100 focus-visible:opacity-100 sm:[@media(hover:hover)]:opacity-0',
      )}
    >
      <PencilIcon aria-hidden className="size-3 shrink-0" />
      {hasFailed ? (
        <span className="text-destructive">Couldn't save. Try again</span>
      ) : note ? (
        <span className="truncate text-secondary-foreground">{note}</span>
      ) : (
        <span className="truncate max-sm:hidden">Why are you watching?</span>
      )}
    </button>
  )
}
