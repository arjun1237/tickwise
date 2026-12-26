import { useRef, type PointerEvent, type RefObject } from 'react'

import type { DrawingTool, Stroke, StrokesDrawing } from './strokes'

/** In pixels. Anything shorter is a click and not a stroke. */
const MIN_LENGTH = 5
/** In pixels, between the points of a scribble */
const STEP = 3

const clamp = (value: number, max: number) => Math.min(max, Math.max(0, value))

interface Draft {
  stroke: Stroke
  start: { x: number; y: number }
  last: { x: number; y: number }
  isLongEnough: boolean
}

/** Lies over a chart while a drawing tool is chosen, and turns drags into strokes. */
export function StrokeLayer({
  pad,
  tool,
  onDraw,
}: {
  pad: RefObject<StrokesDrawing | undefined>
  tool: DrawingTool
  onDraw: (stroke: Stroke) => void
}) {
  const draft = useRef<Draft | null>(null)

  const locate = ({ currentTarget, clientX, clientY }: PointerEvent) => {
    const { left, top } = currentTarget.getBoundingClientRect()
    return { x: clientX - left, y: clientY - top }
  }

  const begin = (event: PointerEvent) => {
    if (!event.isPrimary || event.button !== 0) return
    const area = pad.current?.area()
    const start = locate(event)
    if (!area || start.x > area.width || start.y > area.height) return
    const spot = pad.current?.toSpot(start.x, start.y)
    if (!spot) return
    event.currentTarget.setPointerCapture(event.pointerId)
    draft.current = { stroke: [spot], start, last: start, isLongEnough: false }
  }

  const extend = (event: PointerEvent) => {
    const current = draft.current
    const area = pad.current?.area()
    if (!event.isPrimary || !current || !area) return
    const place = locate(event)
    const x = clamp(place.x, area.width)
    const y = clamp(place.y, area.height)
    const { start, last } = current
    if (tool === 'scribble' && Math.hypot(x - last.x, y - last.y) < STEP) return
    const spot = pad.current?.toSpot(x, y)
    if (!spot) return
    current.stroke = tool === 'line' ? [current.stroke[0]!, spot] : [...current.stroke, spot]
    current.last = { x, y }
    // A scribble may end where it began, but a line can't
    const isFar = Math.hypot(x - start.x, y - start.y) >= MIN_LENGTH
    current.isLongEnough = isFar || (tool === 'scribble' && current.isLongEnough)
    pad.current?.sketch(current.stroke)
  }

  const end = (event: PointerEvent, isKept: boolean) => {
    if (!event.isPrimary) return
    const current = draft.current
    draft.current = null
    pad.current?.sketch(null)
    if (isKept && current?.isLongEnough) onDraw(current.stroke)
  }

  return (
    <div
      aria-hidden
      // Dragging a finger draws instead of scrolling the page
      className="absolute inset-0 z-10 cursor-crosshair touch-none select-none"
      // Otherwise the drag selects the text around the chart, which cancels the stroke
      onMouseDown={(event) => event.preventDefault()}
      onPointerDown={begin}
      onPointerMove={extend}
      onPointerUp={(event) => end(event, true)}
      onPointerCancel={(event) => end(event, false)}
    />
  )
}
