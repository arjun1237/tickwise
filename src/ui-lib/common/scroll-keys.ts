import type { KeyboardEvent } from 'react'

/** How far each key scrolls, from the height of what is visible */
const distances: Record<string, (height: number) => number> = {
  ArrowUp: () => -40,
  ArrowDown: () => 40,
  PageUp: (height) => -height * 0.9,
  PageDown: (height) => height * 0.9,
  ' ': (height) => height * 0.9,
  Home: () => -Infinity,
  End: () => Infinity,
}

/**
 * For a modal: keys that scroll move its own content and never the page behind it, whose scrollbar
 * stays visible. `box` is what scrolls unless the focus is in something else that does.
 */
export function keepScrollKeys(event: KeyboardEvent, box: HTMLElement | null) {
  const { target, key, shiftKey } = event
  const distance = distances[key]
  if (!distance || event.defaultPrevented || !(target instanceof HTMLElement)) return
  if (event.ctrlKey || event.metaKey || event.altKey) return
  if (target.matches('input, textarea, select')) return
  if (key === ' ' && target.matches('button, summary')) return
  event.preventDefault()
  const scrolling = target.closest<HTMLElement>('.overflow-y-auto') ?? box
  if (!scrolling) return
  const top = distance(scrolling.clientHeight) * (key === ' ' && shiftKey ? -1 : 1)
  const { scrollTop, scrollHeight } = scrolling
  scrolling.scrollTo({ top: Math.min(Math.max(scrollTop + top, 0), scrollHeight) })
}
