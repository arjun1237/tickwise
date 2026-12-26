import { useEffect, useState } from 'react'

/** In milliseconds, for the whole future */
const DURATION = 2500

/**
 * How many of `total` hidden days to show. Counts up once `isStarted` is set, or shows all at
 * once for people who prefer less motion. Give the component a new key for each round.
 */
export function useReveal(total: number, isStarted: boolean) {
  const [shown, setShown] = useState(0)
  useEffect(() => {
    if (!isStarted) return
    const isStill = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let start: number | undefined
    let frame = requestAnimationFrame(function step(now) {
      start ??= now
      const part = isStill ? 1 : Math.min(1, (now - start) / DURATION)
      setShown(Math.floor(part * total))
      if (part < 1) frame = requestAnimationFrame(step)
    })
    return () => cancelAnimationFrame(frame)
  }, [isStarted, total])
  return shown
}
