import { PencilIcon } from 'lucide-react'
import { useState } from 'react'

import { updateWatched } from '@/data/storage/watchlist'
import type { Stock } from '@/lib/schemas/market-data'

const LONGEST = 120

/** Why the user watches a stock, in their own words. Click it to change it. */
export function Reason({ stock, note }: { stock: Stock; note: string | undefined }) {
  const [isEditing, setEditing] = useState(false)
  const [hasFailed, setFailed] = useState(false)

  const save = async (text: string) => {
    setEditing(false)
    try {
      await updateWatched(stock.symbol, { note: text.trim() || undefined })
      setFailed(false)
    } catch {
      setFailed(true)
    }
  }

  if (isEditing) {
    return (
      <input
        autoFocus
        aria-label={`Why you watch ${stock.name}`}
        defaultValue={note}
        maxLength={LONGEST}
        placeholder="Why are you watching it?"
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
        note ? `Change your reason for ${stock.name}: ${note}` : `Add a reason for ${stock.name}`
      }
      title={note}
      className="flex h-6 max-w-full items-center gap-1 justify-self-start rounded text-xs font-normal text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
    >
      <PencilIcon aria-hidden className="size-3 shrink-0" />
      <span
        className={
          hasFailed ? 'text-destructive' : note ? 'truncate text-secondary-foreground' : 'truncate'
        }
      >
        {hasFailed ? "Couldn't save. Try again" : (note ?? 'Add a reason')}
      </span>
    </button>
  )
}
