export interface BubbleItem {
  id: string
  /** Decides the area of the bubble */
  size: number
  /** Decides how far left or right it goes */
  value: number
}

export interface Bubble {
  id: string
  /** Centre, in pixels from the top left */
  x: number
  y: number
  radius: number
}

/** Wide enough to tap. */
const SMALLEST = 12
/** Wide enough for the first letters of a name. Only gets smaller when it is crowded. */
const SMALL = 18
const CROWDED_SHARE = 0.6
const GAP = 2
/** Bubbles shrink by this much at a time until all of them fit. */
const SHRINK = 0.9

const largestRadius = (width: number, height: number) =>
  Math.max(Math.min(height * 0.24, width * 0.11), SMALLEST)

/**
 * Packs bubbles around a horizontal line without overlaps. The horizontal position is exact
 * and shows the value, from `-limit` at the left to `limit` at the right. Values beyond it stop
 * at the edge. The vertical position only makes room and has no meaning.
 */
export function packBubbles(items: BubbleItem[], width: number, height: number, limit: number) {
  const largest = Math.max(...items.map(({ size }) => size))
  // The biggest first, in the middle. The order doesn't follow the values, so that live moves
  // shift bubbles a little instead of shuffling them.
  const sorted = [...items].sort((a, b) => b.size - a.size)

  for (let scale = largestRadius(width, height); ; scale *= SHRINK) {
    const small = Math.min(Math.max(scale * CROWDED_SHARE, SMALLEST), SMALL)
    const placed: Bubble[] = []
    sorted.forEach(({ id, size, value }, i) => {
      const radius = Math.max(Math.sqrt(size / largest) * scale, small)
      const x = bubblePosition(value, width, height, limit)
      placed.push({ id, x, y: freeOffset(x, radius, i % 2 === 0 ? 1 : -1, placed), radius })
    })
    const fits = placed.every(({ y, radius }) => Math.abs(y) + radius <= height / 2)
    if (fits || scale <= SMALLEST) {
      return placed.map((bubble) => {
        const room = Math.max(height / 2 - bubble.radius, 0)
        return { ...bubble, y: height / 2 + Math.min(Math.max(bubble.y, -room), room) }
      })
    }
  }
}

/** Where a value is on the horizontal axis, in pixels. Leaves room for half a bubble at the edges. */
export function bubblePosition(value: number, width: number, height: number, limit: number) {
  const share = Math.min(Math.max(value / limit, -1), 1)
  return width / 2 + share * (width / 2 - largestRadius(width, height))
}

/** The free place nearest to the middle line. `side` decides between two that are equally near. */
function freeOffset(x: number, radius: number, side: 1 | -1, placed: Bubble[]) {
  const near = placed
    .map((other) => ({ y: other.y, dx: other.x - x, reach: other.radius + radius + GAP }))
    .filter(({ dx, reach }) => Math.abs(dx) < reach)
    .map(({ y, dx, reach }) => ({ y, clear: Math.sqrt(reach * reach - dx * dx) }))
  return [0, ...near.flatMap(({ y, clear }) => [y + clear, y - clear])]
    .sort((a, b) => Math.abs(a) - Math.abs(b) || (b - a) * side)
    .find((offset) => near.every(({ y, clear }) => Math.abs(offset - y) >= clear - 1e-6))!
}
