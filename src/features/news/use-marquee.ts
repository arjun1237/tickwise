import { useEffect, useLayoutEffect, useRef, useState } from 'react'

import { useSize } from '@/ui-lib/common/use-size'

/** Pixels per second, slow enough to read a headline as it passes. */
const SPEED = 45
/** After a swipe, so that the list has come to rest */
const TOUCH_REST = 3000

/**
 * Moves a track that holds the same list several times, so that it never runs empty. It stands
 * still under the mouse and while the keyboard is in it. It then becomes a normal scrolling list
 * at the same place, so any story can be reached, and goes on from wherever it was left.
 */
export function useMarquee(isPaused: boolean) {
  const { ref: viewport, width: room } = useSize<HTMLDivElement>()
  const { ref: list, width } = useSize<HTMLUListElement>()
  const track = useRef<HTMLDivElement>(null)
  const [isPointed, setIsPointed] = useState(false)
  const [isFocused, setIsFocused] = useState(false)
  const [isVisible, setIsVisible] = useState(true)
  const rest = useRef<ReturnType<typeof setTimeout>>(undefined)
  const isMoving = !isPaused && !isPointed && !isFocused && isVisible && width > 0

  useEffect(() => () => clearTimeout(rest.current), [])

  // Moving costs some work in every frame, which would be wasted once it is scrolled away
  useEffect(() => {
    const observer = new IntersectionObserver((entries) =>
      setIsVisible(entries.at(-1)!.isIntersecting),
    )
    observer.observe(viewport.current!)
    return () => observer.disconnect()
  }, [viewport])

  useLayoutEffect(() => {
    const box = viewport.current
    if (!isMoving || !box || !track.current) return
    const start = box.scrollLeft % width
    box.scrollTo({ left: 0 })
    const animation = track.current.animate(
      [{ transform: 'translateX(0)' }, { transform: `translateX(${-width}px)` }],
      { duration: (width / SPEED) * 1000, iterations: Infinity },
    )
    animation.currentTime = (start / SPEED) * 1000
    return () => {
      const moved = (Number(animation.currentTime) / 1000) * SPEED
      animation.cancel()
      box.scrollTo({ left: moved % width })
      // That undid the browser's own scrolling to the link the keyboard has reached
      const focused = box.querySelector(':focus-visible')
      focused?.scrollIntoView({ block: 'nearest', inline: 'center' })
    }
  }, [isMoving, width, viewport])

  const holdHandlers = {
    onPointerEnter: () => {
      clearTimeout(rest.current)
      setIsPointed(true)
    },
    onPointerLeave: ({ pointerType }: { pointerType: string }) => {
      clearTimeout(rest.current)
      if (pointerType === 'mouse') setIsPointed(false)
      else rest.current = setTimeout(() => setIsPointed(false), TOUCH_REST)
    },
    // Not after a click, which would keep it still for good
    onFocus: ({ target }: { target: Element }) => setIsFocused(target.matches(':focus-visible')),
    onBlur: () => setIsFocused(false),
  }
  return {
    viewport,
    track,
    list,
    /** How many lists it takes to fill the line until the first one starts again */
    lists: width > 0 ? Math.ceil(room / width) + 1 : 1,
    holdHandlers,
  }
}
