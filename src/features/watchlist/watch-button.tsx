import { StarIcon } from 'lucide-react'
import { useState } from 'react'

import { setWatched, useIsWatched } from '@/data/storage/watchlist'
import type { Stock } from '@/lib/schemas/market-data'
import { Button } from '@/ui-lib/primitives/button'
import { cn } from '@/ui-lib/utils'

/** Adds a stock to the watchlist or removes it. */
export function WatchButton({ stock, showText = false }: { stock: Stock; showText?: boolean }) {
  const isWatched = useIsWatched(stock.symbol)
  const [hasFailed, setFailed] = useState(false)

  const toggle = async () => {
    try {
      await setWatched(stock.symbol, !isWatched)
      setFailed(false)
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
