import { useSyncExternalStore } from 'react'

import { lessons } from './contents'

const anchors = lessons.flatMap(({ id, topics }) => [id, ...topics.map((topic) => topic.id)])

/** A heading counts as current once it is this close to the top of the window, in pixels. */
const NEAR_TOP = 120

const topOf = (id: string) => document.getElementById(id)?.getBoundingClientRect().top ?? Infinity

function currentAnchor() {
  const { scrollHeight, clientHeight } = document.documentElement
  if (window.scrollY > 0 && window.scrollY + clientHeight >= scrollHeight - 2) {
    // The last topics can't reach the top of the window, so go by the link that was used
    const chosen = anchors.find((id) => `#${id}` === window.location.hash)
    if (chosen && topOf(chosen) >= 0 && topOf(chosen) < clientHeight) return chosen
    return anchors.at(-1)
  }
  return anchors.findLast((id) => topOf(id) <= NEAR_TOP)
}

function onMove(callback: () => void) {
  window.addEventListener('scroll', callback, { passive: true })
  window.addEventListener('resize', callback)
  return () => {
    window.removeEventListener('scroll', callback)
    window.removeEventListener('resize', callback)
  }
}

/** The lesson or topic that is being read, or undefined above the first one. */
export const useCurrentAnchor = () => useSyncExternalStore(onMove, currentAnchor)
