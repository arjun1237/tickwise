import { describe, expect, it } from 'vitest'

import { bubblePosition, freeHidden, packBubbles, planLanes, type Bubble } from './bubbles'

const WIDTH = 1200
const HEIGHT = 300
// Thirty stocks of very different sizes, most of them close to zero
const items = Array.from({ length: 30 }, (_, i) => ({
  id: `S${i}`,
  size: 1000 / (i + 1),
  value: Math.sin(i * 7) ** 3 * 0.02,
}))

const overlaps = (bubbles: Bubble[]) =>
  bubbles.flatMap((a, i) =>
    bubbles
      .slice(i + 1)
      .filter((b) => Math.hypot(a.x - b.x, a.y - b.y) < a.radius + b.radius)
      .map((b) => `${a.id} ${b.id}`),
  )

describe('packBubbles', () => {
  it.each([
    ['a wide screen', WIDTH, HEIGHT],
    ['a phone', 340, 340],
  ])('keeps all bubbles apart and inside on %s', (_, width, height) => {
    const bubbles = packBubbles(items, width, height, 0.02)
    expect(bubbles).toHaveLength(items.length)
    expect(overlaps(bubbles)).toEqual([])
    for (const { x, y, radius } of bubbles) {
      expect(Math.min(x, y) - radius).toBeGreaterThanOrEqual(0)
      expect(x + radius).toBeLessThanOrEqual(width)
      expect(y + radius).toBeLessThanOrEqual(height)
    }
  })

  it('shows the value by the horizontal position alone', () => {
    const bubbles = packBubbles(items, WIDTH, HEIGHT, 0.02)
    for (const { id, value } of items) {
      const { x } = bubbles.find((bubble) => bubble.id === id)!
      expect(x).toBe(bubblePosition(value, WIDTH, HEIGHT, 0.02))
    }
  })

  it('gives bigger companies bigger bubbles, by area', () => {
    const [big, small] = packBubbles(
      [
        { id: 'small', size: 1, value: -0.01 },
        { id: 'big', size: 4, value: 0.01 },
      ],
      WIDTH,
      HEIGHT,
      0.02,
    )
    expect([big!.id, small!.id]).toEqual(['big', 'small'])
    expect(big!.radius / small!.radius).toBeCloseTo(2)
  })
})

it('puts zero in the middle and stops at the edges', () => {
  const at = (value: number) => bubblePosition(value, WIDTH, HEIGHT, 0.02)
  expect(at(0)).toBe(WIDTH / 2)
  expect(at(0.5)).toBe(at(0.02))
  expect(at(-0.5)).toBe(at(-0.02))
  expect(at(0.01)).toBeGreaterThan(at(0))
})

describe('lanes', () => {
  // Each starts at zero and ends at its value
  const paths = items.map(({ id, size, value }) => ({ id, size, path: [0, value / 2, value] }))
  const lanes = planLanes(paths, WIDTH, HEIGHT, 0.02)

  it('has one for every bubble, inside the field and the biggest first', () => {
    expect(lanes.map(({ id }) => id)).toEqual(items.map(({ id }) => id))
    for (const { y, radius } of lanes) {
      expect(y - radius).toBeGreaterThanOrEqual(0)
      expect(y + radius).toBeLessThanOrEqual(HEIGHT)
    }
  })

  it('stays as it is while no bubble is hidden', () => {
    expect(freeHidden(lanes, paths, WIDTH, HEIGHT, 0.02)).toBe(lanes)
  })

  it('moves only the smaller of two bubbles that end up on top of each other', () => {
    const pair = [
      { id: 'big', size: 4, path: [0.01] },
      { id: 'small', size: 1, path: [0.01] },
    ]
    const covered = [
      { id: 'big', radius: 60, y: 150 },
      { id: 'small', radius: 20, y: 150 },
    ]
    const [big, small] = freeHidden(covered, pair, WIDTH, HEIGHT, 0.02)
    expect(big).toEqual(covered[0])
    expect(Math.abs(small!.y - 150)).toBeGreaterThanOrEqual(80)
  })
})
