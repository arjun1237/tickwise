import { describe, expect, it } from 'vitest'

import { zoomView } from './chart-zoom'

const limits = { min: 0.5, max: 100 }

describe('zoomView', () => {
  it('keeps the latest bar in place while it is in sight', () => {
    expect(zoomView({ spacing: 8, offset: 7 }, 2, 800, limits)).toEqual({
      spacing: 16,
      offset: 3.5,
    })
    expect(zoomView({ spacing: 8, offset: 7 }, 0.5, 800, limits)).toEqual({
      spacing: 4,
      offset: 14,
    })
  })

  it('keeps the middle in place when the latest bar is out of sight', () => {
    // The middle is 50 bars from the right edge, so 150 before the latest one
    const zoomed = zoomView({ spacing: 8, offset: -100 }, 2, 800, limits)
    expect(zoomed).toEqual({ spacing: 16, offset: -125 })
    expect(zoomView(zoomed, 0.5, 800, limits)).toEqual({ spacing: 8, offset: -100 })
  })

  it('stops at the limits without moving', () => {
    expect(zoomView({ spacing: 100, offset: -5 }, 2, 800, limits)).toEqual({
      spacing: 100,
      offset: -5,
    })
    expect(zoomView({ spacing: 0.5, offset: 3 }, 0.5, 800, limits)).toEqual({
      spacing: 0.5,
      offset: 3,
    })
  })

  it('never zooms the other way when already past a limit', () => {
    expect(zoomView({ spacing: 120, offset: 0 }, 2, 800, limits).spacing).toBe(120)
    expect(zoomView({ spacing: 0.4, offset: 0 }, 0.5, 800, limits).spacing).toBe(0.4)
  })
})
