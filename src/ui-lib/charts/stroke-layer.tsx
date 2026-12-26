import type { IChartApi } from 'lightweight-charts'
import { useEffect, useRef, type PointerEvent, type RefObject } from 'react'

import type { DrawingTool, Ink, Stroke } from '@/lib/drawing'

import { useChartColors, type ChartColors } from './colors'
import type { StrokesDrawing } from './strokes'

/** In pixels. Anything shorter is a click and not a stroke. */
const MIN_LENGTH = 4
/** In pixels, between the points of a scribble */
const STEP = 2

/** A pen as the pointer, which draws at its tip. In both themes it stands out from the chart. */
function penCursor({ background, strongText }: ChartColors) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="${background}" stroke="${strongText}" stroke-width="1.5" stroke-linejoin="round"><path d="M2 22l1.5-6L17 2.5a2.1 2.1 0 0 1 3 0l1.5 1.5a2.1 2.1 0 0 1 0 3L8 20.5z"/><path d="M14.5 5l4.5 4.5M3.5 16L8 20.5"/></svg>`
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") 2 22, crosshair`
}

const clamp = (value: number, max: number) => Math.min(max, Math.max(0, value))

interface Place {
  x: number
  y: number
}

interface Draft {
  pad: StrokesDrawing
  stroke: Stroke
  start: Place
  last: Place
  isLongEnough: boolean
}

/** The pane at a height in the window, or the nearest one. */
function findPad(pads: Map<string, StrokesDrawing>, y: number) {
  let nearest: { on: string; pad: StrokesDrawing; distance: number } | undefined
  for (const [on, pad] of pads) {
    const area = pad.area()
    if (!area) continue
    const distance = Math.max(area.top - y, y - area.top - area.height, 0)
    if (!nearest || distance < nearest.distance) nearest = { on, pad, distance }
  }
  return nearest
}

/** In pixels within the pane. Stays inside it, so no stroke is lost at the edges. */
function locate(pad: StrokesDrawing, { clientX, clientY }: { clientX: number; clientY: number }) {
  const area = pad.area()
  if (!area) return null
  return { x: clamp(clientX - area.left, area.width), y: clamp(clientY - area.top, area.height) }
}

/**
 * Lies over a chart while a drawing tool is chosen, and turns drags into strokes. The wheel still
 * goes to the chart.
 */
export function StrokeLayer({
  chart,
  pads,
  tool,
  ink,
  onDraw,
}: {
  chart: RefObject<IChartApi | undefined>
  /** By the id of the series they draw over */
  pads: RefObject<Map<string, StrokesDrawing>>
  tool: DrawingTool
  ink: Ink
  onDraw: (stroke: Stroke) => void
}) {
  /** One for each finger, as the next stroke can begin before the last one ends */
  const drafts = useRef(new Map<number, Draft>())
  const layer = useRef<HTMLDivElement>(null)
  const colors = useChartColors()

  useEffect(() => {
    const element = layer.current!
    const passOn = (event: WheelEvent) => {
      const copy = new WheelEvent(event.type, event)
      // The chart cancels it when it zooms. Otherwise the page scrolls as usual.
      if (chart.current?.chartElement().dispatchEvent(copy) === false) event.preventDefault()
    }
    // Not `onWheel`, as React's listener can't keep the page from scrolling
    element.addEventListener('wheel', passOn, { passive: false })
    return () => element.removeEventListener('wheel', passOn)
  }, [chart])

  const begin = (event: PointerEvent) => {
    if (event.button !== 0) return
    const found = findPad(pads.current, event.clientY)
    const start = found && locate(found.pad, event)
    const spot = start && found.pad.toSpot(start.x, start.y)
    if (!spot) return
    event.currentTarget.setPointerCapture(event.pointerId)
    drafts.current.set(event.pointerId, {
      pad: found.pad,
      stroke: { on: found.on, ink, spots: [spot] },
      start,
      last: start,
      isLongEnough: false,
    })
  }

  const extend = ({ pointerId, nativeEvent }: PointerEvent) => {
    const draft = drafts.current.get(pointerId)
    if (!draft) return
    const { pad, stroke, start } = draft
    // The browser joins quick movements into one event. Its last place alone would cut corners,
    // and make a quick loop look like a click.
    const joined = nativeEvent.getCoalescedEvents()
    for (const event of joined.length > 0 ? joined : [nativeEvent]) {
      const place = locate(pad, event)
      if (!place) return
      const { x, y } = place
      if (tool === 'scribble' && Math.hypot(x - draft.last.x, y - draft.last.y) < STEP) continue
      const spot = pad.toSpot(x, y)
      if (!spot) return
      stroke.spots = tool === 'line' ? [stroke.spots[0]!, spot] : [...stroke.spots, spot]
      draft.last = place
      // A scribble may end where it began, but a line can't
      const isFar = Math.hypot(x - start.x, y - start.y) >= MIN_LENGTH
      draft.isLongEnough = isFar || (tool === 'scribble' && draft.isLongEnough)
    }
    pad.sketch(pointerId, stroke)
  }

  // Also when the browser cancels it, so nothing that was drawn disappears
  const end = ({ pointerId }: PointerEvent) => {
    const draft = drafts.current.get(pointerId)
    if (!draft) return
    drafts.current.delete(pointerId)
    draft.pad.sketch(pointerId, null)
    if (draft.isLongEnough) onDraw(draft.stroke)
  }

  return (
    <div
      ref={layer}
      aria-hidden
      // Dragging a finger draws instead of scrolling the page
      className="absolute inset-0 z-10 touch-none select-none"
      style={{ cursor: penCursor(colors) }}
      // Otherwise the drag selects the text around the chart, which cancels the stroke
      onMouseDown={(event) => event.preventDefault()}
      onPointerDown={begin}
      onPointerMove={extend}
      onPointerUp={(event) => {
        extend(event)
        end(event)
      }}
      onPointerCancel={end}
    />
  )
}
