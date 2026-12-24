import { describe, expect, it } from 'vitest'

import type { Candle } from '@/lib/schemas/market-data'

import { findRunUp } from './run-up'

const closing = (closes: number[]): Candle[] =>
  closes.map((close, i) => ({ time: i, open: close, high: close, low: close, close, volume: 1 }))
const rules = { back: 1, ahead: 2 }

/** Goes up and down by 1, with a jump to 120 every 20 candles that is lost right after. */
const jumpy = Array.from({ length: 200 }, (_, i) => (i % 20 === 19 ? 120 : 100 + (i % 2)))

it('needs enough history', () => {
  expect(findRunUp([], rules)).toBeNull()
  expect(findRunUp(closing(jumpy.slice(0, 101)), rules)).toBeNull()
  expect(findRunUp(closing(jumpy.slice(0, 102)), rules)).not.toBeNull()
})

describe('the latest move', () => {
  it('is ordinary when it is like most others', () => {
    const found = findRunUp(closing([...jumpy, 100, 100.5]), rules)!
    expect(found).toMatchObject({ kind: 'ordinary', after: null })
    expect(found.move).toBeCloseTo(0.005)
  })

  it('is a jump or a drop when it is among the biggest', () => {
    const jump = findRunUp(closing([...jumpy, 100, 130]), rules)!
    expect(jump).toMatchObject({ kind: 'jump', rank: 1 })
    expect(findRunUp(closing([...jumpy, 100, 70]), rules)).toMatchObject({ kind: 'drop', rank: 0 })
  })

  it('is never a jump when it fell, or a drop when it rose', () => {
    const rising = Array.from({ length: 150 }, (_, i) => 100 * 1.02 ** i)
    const falling = Array.from({ length: 150 }, (_, i) => 100 * 0.98 ** i)
    expect(findRunUp(closing([...rising, rising.at(-1)! * 1.001]), rules)!.kind).toBe('ordinary')
    expect(findRunUp(closing([...falling, falling.at(-1)! * 0.999]), rules)!.kind).toBe('ordinary')
  })
})

describe('what came after', () => {
  it('counts a jump that lasts several candles once', () => {
    // Ten climbs of three candles each, every one followed by a fall
    const climbs = Array.from({ length: 10 }, () => [
      ...Array<number>(27).fill(100),
      110,
      121,
      133,
    ]).flat()
    const found = findRunUp(closing([...climbs, 100, 120]), { back: 1, ahead: 3 })!
    expect(found.after).toEqual({ count: 10, higher: 0 })
  })

  it('leaves out jumps whose outcome is not known yet', () => {
    const quiet = Array<number>(150).fill(100)
    const { after } = findRunUp(closing([...quiet, 120, 120, 144]), rules)!
    expect(after!.higher).toBe(0)
  })

  it('compares with any other moment', () => {
    const rising = Array.from({ length: 150 }, (_, i) => 100 + i)
    expect(findRunUp(closing(rising), rules)!.usuallyHigher).toBe(1)
  })
})
