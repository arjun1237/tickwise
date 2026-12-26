import { useId, useState } from 'react'

import { saveScreen } from '@/data/storage/screens'
import type { SavedScreen } from '@/data/storage/db'
import type { Market } from '@/lib/schemas/market-data'
import type { Screen } from '@/lib/screener/filters'
import { Button } from '@/ui-lib/primitives/button'

/** Saves the filters under a name, with the stocks that match now. */
export function SaveForm({
  market,
  screen,
  symbols,
  saved,
}: {
  market: Market
  screen: Screen
  /** The stocks that match now */
  symbols: string[]
  saved: SavedScreen[]
}) {
  const id = useId()
  const [name, setName] = useState('')
  const [hasFailed, setFailed] = useState(false)
  const trimmed = name.trim()
  const isReplacing = saved.some((other) => other.name === trimmed)
  const save = async () => {
    const savedAt = Date.now()
    try {
      await saveScreen({ market, name: trimmed, screen, savedAt, seen: { at: savedAt, symbols } })
      setName('')
      setFailed(false)
    } catch {
      setFailed(true)
    }
  }
  return (
    <form
      className="grid grid-cols-1 gap-2"
      onSubmit={(event) => {
        event.preventDefault()
        if (trimmed) void save()
      }}
    >
      <label htmlFor={id} className="text-xs text-secondary-foreground">
        Save these filters to see later which stocks joined or left.
      </label>
      <div className="flex gap-2">
        <input
          id={id}
          value={name}
          maxLength={40}
          placeholder="Name of the screen"
          autoComplete="off"
          onChange={({ target }) => setName(target.value)}
          className="h-8 min-w-0 flex-1 rounded-lg border border-input bg-inset px-2.5 text-base outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring sm:text-sm"
        />
        <Button type="submit" disabled={!trimmed}>
          {isReplacing ? 'Replace' : 'Save'}
        </Button>
      </div>
      {hasFailed && (
        <p role="alert" className="text-xs text-destructive">
          Couldn&apos;t save. Your browser may be blocking storage.
        </p>
      )}
    </form>
  )
}
