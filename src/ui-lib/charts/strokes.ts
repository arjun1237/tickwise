import type {
  IPrimitivePaneView,
  ISeriesPrimitive,
  Logical,
  SeriesAttachedParameter,
  Time,
} from 'lightweight-charts'

import { toMoment, type Spot, type Stroke } from '@/lib/drawing'

import { inkColour, type ChartColors } from './colors'

/** Two bars to measure between: the library only gives the position of whole bars. */
const FAR_BAR = 100
const LINE_WIDTH = 2.5

/** Draws what the user drew in one pane, on top of its first series. */
export class StrokesDrawing implements ISeriesPrimitive<Time> {
  #strokes: Stroke[] = []
  #colors: ChartColors | undefined
  /** Strokes that are being drawn, one for each finger */
  readonly #drafts = new Map<number, Stroke>()
  #times: number[] = []
  #indexes = new Map<number, number>()
  #chart: SeriesAttachedParameter<Time> | undefined

  readonly #views: IPrimitivePaneView[] = [
    {
      zOrder: () => 'top',
      renderer: () => ({
        draw: (target) =>
          target.useMediaCoordinateSpace(({ context }) => {
            context.lineWidth = LINE_WIDTH
            context.lineCap = 'round'
            context.lineJoin = 'round'
            this.#strokes.forEach((stroke) => this.#trace(context, stroke))
            this.#drafts.forEach((stroke) => this.#trace(context, stroke))
          }),
      }),
    },
  ]

  attached(chart: SeriesAttachedParameter<Time>) {
    this.#chart = chart
  }

  detached() {
    this.#chart = undefined
  }

  paneViews() {
    return this.#views
  }

  show(strokes: Stroke[], colors: ChartColors) {
    this.#strokes = strokes
    this.#colors = colors
    this.#chart?.requestUpdate()
  }

  /** The time of every bar on the chart. */
  setTimes(times: number[]) {
    this.#times = times
    this.#indexes = new Map(times.map((time, i) => [time, i]))
  }

  /** Shows a stroke while it is being drawn, or removes it. */
  sketch(pointer: number, draft: Stroke | null) {
    if (draft) this.#drafts.set(pointer, draft)
    else this.#drafts.delete(pointer)
    this.#chart?.requestUpdate()
  }

  /** Where its pane is in the window, without the price axis. */
  area() {
    const pane = this.#chart?.series.getPane().getHTMLElement()
    if (!this.#chart || !pane) return null
    const { left, top, height } = pane.getBoundingClientRect()
    return { left, top, height, width: this.#chart.chart.timeScale().width() }
  }

  /** From pixels within its area. */
  toSpot(x: number, y: number): Spot | null {
    const bars = this.#bars()
    const value = this.#chart?.series.coordinateToPrice(y)
    if (!bars || value == null || this.#times.length === 0) return null
    return { ...toMoment(this.#times, (x - bars.start) / bars.width), value }
  }

  #bars() {
    const scale = this.#chart?.chart.timeScale()
    const start = scale?.logicalToCoordinate(0 as Logical)
    const far = scale?.logicalToCoordinate(FAR_BAR as Logical)
    if (start == null || far == null || far === start) return null
    return { start, width: (far - start) / FAR_BAR }
  }

  #trace(context: CanvasRenderingContext2D, { ink, spots }: Stroke) {
    const bars = this.#bars()
    if (!bars || !this.#colors) return
    const points: { x: number; y: number }[] = []
    for (const { time, offset, value } of spots) {
      const index = this.#indexes.get(time)
      const y = this.#chart?.series.priceToCoordinate(value)
      // Its candle can be too old for the chart by now
      if (index === undefined || y == null) return
      points.push({ x: bars.start + (index + offset) * bars.width, y })
    }
    const last = points.at(-1)
    if (!last || points.length < 2) return
    context.strokeStyle = inkColour(ink, this.#colors)
    context.beginPath()
    context.moveTo(points[0]!.x, points[0]!.y)
    // Curves through the middle between points, so a scribble has no corners
    points.slice(1, -1).forEach(({ x, y }, i) => {
      const next = points[i + 2]!
      context.quadraticCurveTo(x, y, (x + next.x) / 2, (y + next.y) / 2)
    })
    context.lineTo(last.x, last.y)
    context.stroke()
  }
}
