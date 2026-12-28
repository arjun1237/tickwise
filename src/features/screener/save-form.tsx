import { useId, useState } from 'react'

import { saveScreen } from '@/data/storage/screens'
import type { SavedScreen } from '@/data/storage/db'
import type { Market } from '@/lib/schemas/market-data'
import type { Screen } from '@/lib/screener/filters'
import { Button } from '@/ui-lib/primitives/button'

import { typeTexts } from './wording'

/** Saves the filters under a name, with what matches now. */
export function SaveForm({
  market,
  screen,
  symbols,
  saved,
}: {
  market: Market
  screen: Screen
  /** What matches now */
  symbols: string[]
  /** All of this market, as a name is only used once in it */
  saved: SavedScreen[]
}) {
  const id = useId()
  const [name, setName] = useState('')
  const [hasFailed, setFailed] = useState(false)
  const trimmed = name.trim()
  const { noun } = typeTexts[screen.type]
  const sameName = saved.find((other) => other.name === trimmed)
  const isReplacing = sameName?.screen.type === screen.type
  // Otherwise a screen for ETFs would silently replace one for stocks
  const isTaken = sameName !== undefined && !isReplacing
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
        if (trimmed && !isTaken) void save()
      }}
    >
      <label htmlFor={id} className="text-xs text-secondary-foreground">
        Save these filters to see later which {noun}s joined or left.
      </label>
      <div className="flex gap-2">
        <input
          id={id}
          value={name}
          maxLength={40}
          placeholder="Name of the screen"
          autoComplete="off"
          aria-invalid={isTaken}
          aria-describedby={isTaken ? `${id}-taken` : undefined}
          onChange={({ target }) => setName(target.value)}
          className="h-8 min-w-0 flex-1 rounded-lg border border-input bg-inset px-2.5 text-base outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring sm:text-sm"
        />
        <Button type="submit" disabled={!trimmed || isTaken}>
          {isReplacing ? 'Replace' : 'Save'}
        </Button>
      </div>
      {isTaken && (
        <p id={`${id}-taken`} role="alert" className="text-xs text-destructive">
          Your screen for {typeTexts[sameName.screen.type].noun}s has this name. Choose another one.
        </p>
      )}
      {hasFailed && (
        <p role="alert" className="text-xs text-destructive">
          Couldn&apos;t save. Your browser may be blocking storage.
        </p>
      )}
    </form>
  )
}
