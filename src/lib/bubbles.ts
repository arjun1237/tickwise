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

/** A bubble with everything its value was so far, oldest first. The last one is the latest. */
export interface BubblePath {
  id: string
  size: number
  path: number[]
}

/** What stays the same about a bubble while its value changes. */
export type Lane = Omit<Bubble, 'x'>

/** Packed bubbles leave no room for others to pass, so all but the small ones shrink a little. */
const ROOM_TO_PASS = 0.85
/** How much more an overlap counts at the latest values than at an earlier moment. */
const LATEST_WEIGHT = 100
const HEIGHT_STEP = 4
/** Later rounds find better places, once it is clear where the others are. */
const ROUNDS = 4
/** A bubble is hidden if a bigger one overlaps it by more than this share of its width. */
const HIDDEN_SHARE = 0.8

/**
 * Gives each bubble one height and size for all of its values, so that it only ever moves
 * sideways. Bubbles can pass over each other on the way, but hardly touch at the latest values.
 */
export function planLanes(
  items: BubblePath[],
  width: number,
  height: number,
  limit: number,
): Lane[] {
  const latest = items.map(({ id, size, path }) => ({ id, size, value: path.at(-1) ?? 0 }))
  // The biggest first, as packed
  let lanes: Lane[] = packBubbles(latest, width, height, limit).map(({ id, radius }) => ({
    id,
    radius: Math.max(radius * ROOM_TO_PASS, Math.min(radius, SMALL)),
    y: NaN,
  }))
  const track = tracks(items, width, height, limit)
  for (let round = 0; round < ROUNDS; round++) {
    for (const { id } of lanes) lanes = withBestHeight(id, lanes, track, height)
  }
  return lanes
}

/** The same lanes, with a new height only for bubbles that are nearly covered at the latest values. */
export function freeHidden(
  lanes: Lane[],
  items: BubblePath[],
  width: number,
  height: number,
  limit: number,
): Lane[] {
  const track = tracks(items, width, height, limit)
  let freed = lanes
  // The biggest first, so it is always the smaller one that moves
  lanes.forEach(({ id }, i) => {
    const bubble = freed[i]!
    const isHidden = freed.slice(0, i).some((bigger) => {
      const x = track.get(id)!.at(-1)! - track.get(bigger.id)!.at(-1)!
      const overlap = bigger.radius + bubble.radius - Math.hypot(x, bigger.y - bubble.y)
      return overlap > bubble.radius * 2 * HIDDEN_SHARE
    })
    if (isHidden) freed = withBestHeight(id, freed, track, height)
  })
  return freed
}

type Tracks = Map<string, number[]>

const tracks = (items: BubblePath[], width: number, height: number, limit: number): Tracks =>
  new Map(
    items.map(({ id, path }) => [
      id,
      path.map((value) => bubblePosition(value, width, height, limit)),
    ]),
  )

/** Moves one bubble to the height where it overlaps the others least, near the middle if it can. */
function withBestHeight(id: string, lanes: Lane[], track: Tracks, height: number): Lane[] {
  const { radius } = lanes.find((lane) => lane.id === id)!
  const xs = track.get(id)!
  const others = lanes.filter((lane) => lane.id !== id && !Number.isNaN(lane.y))
  let best = height / 2
  let lowest = Infinity
  for (let y = radius; y <= height - radius; y += HEIGHT_STEP) {
    let cost = Math.abs(y - height / 2) * 0.002
    for (const other of others) {
      const apart = Math.abs(other.y - y)
      const reach = other.radius + radius + GAP
      if (apart >= reach) continue
      const smaller = Math.min(other.radius, radius)
      const otherXs = track.get(other.id)!
      xs.forEach((x, i) => {
        const across = x - otherXs[i]!
        const overlap = reach - Math.sqrt(across * across + apart * apart)
        if (overlap > 0)
          cost += (overlap / smaller) ** 2 * (i === xs.length - 1 ? LATEST_WEIGHT : 1)
      })
    }
    if (cost < lowest) {
      lowest = cost
      best = y
    }
  }
  return lanes.map((lane) => (lane.id === id ? { ...lane, y: best } : lane))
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
