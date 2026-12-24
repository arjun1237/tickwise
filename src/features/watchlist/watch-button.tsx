import { StarIcon } from 'lucide-react'
import { useState } from 'react'

import { unwatch, useIsWatched, type WatchedStock } from '@/data/storage/watchlist'
import type { Stock } from '@/lib/schemas/market-data'
import { Button } from '@/ui-lib/primitives/button'
import { cn } from '@/ui-lib/utils'

import { useWatch } from './use-watch'

/** Adds a stock to the watchlist or removes it. */
export function WatchButton({
  stock,
  showText = false,
  onRemoved,
}: {
  stock: Stock
  showText?: boolean
  /** Receives what was saved, to offer an undo */
  onRemoved?: (saved: WatchedStock) => void
}) {
  const isWatched = useIsWatched(stock.symbol)
  const add = useWatch()
  const [hasFailed, setFailed] = useState(false)

  const toggle = async () => {
    setFailed(false)
    try {
      if (!isWatched) return await add(stock.symbol)
      const saved = await unwatch(stock.symbol)
      if (saved) onRemoved?.(saved)
    } catch {
      setFailed(true)
    }
  }

  const action = isWatched ? 'Remove from watchlist' : 'Add to watchlist'
  const text = hasFailed ? "Couldn't save. Try again" : action
  return (
    <Button
      // Stands out only while there is something to add
      variant={!showText ? 'ghost' : isWatched || hasFailed ? 'outline' : 'default'}
      size={showText ? 'lg' : 'icon'}
      aria-label={showText ? undefined : `${text}: ${stock.name}`}
      title={text}
      className={cn(hasFailed && 'text-destructive')}
      onClick={() => void toggle()}
    >
      <StarIcon className={cn(isWatched && 'fill-warning text-warning')} />
      {showText && text}
    </Button>
  )
}
