import type {
  IPrimitivePaneView,
  ISeriesPrimitive,
  Logical,
  SeriesAttachedParameter,
  Time,
} from 'lightweight-charts'

export type DrawingTool = 'line' | 'scribble'

/** A place on the chart, which stays the same when the chart rescales. */
export interface Spot {
  /** Position on the time axis, from 0 at the first bar. Can lie between two bars. */
  bar: number
  price: number
}

/** A straight line has two spots, a scribble has many. */
export type Stroke = Spot[]

/** Two bars to measure between: the library only gives the position of whole bars. */
const FAR_BAR = 100
const LINE_WIDTH = 2.5

/** Draws what the user drew, on top of a series. */
export class StrokesDrawing implements ISeriesPrimitive<Time> {
  #strokes: Stroke[] = []
  #colour = ''
  /** The stroke that is being drawn */
  #draft: Stroke | null = null
  #chart: SeriesAttachedParameter<Time> | undefined

  readonly #views: IPrimitivePaneView[] = [
    {
      zOrder: () => 'top',
      renderer: () => ({
        draw: (target) =>
          target.useMediaCoordinateSpace(({ context }) => {
            context.strokeStyle = this.#colour
            context.lineWidth = LINE_WIDTH
            context.lineCap = 'round'
            context.lineJoin = 'round'
            this.#strokes.forEach((stroke) => this.#trace(context, stroke))
            if (this.#draft) this.#trace(context, this.#draft)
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

  show(strokes: Stroke[], colour: string) {
    this.#strokes = strokes
    this.#colour = colour
    this.#chart?.requestUpdate()
  }

  sketch(draft: Stroke | null) {
    this.#draft = draft
    this.#chart?.requestUpdate()
  }

  /** The size in pixels that can be drawn on, from the top left. */
  area() {
    if (!this.#chart) return null
    const { chart, series } = this.#chart
    return { width: chart.timeScale().width(), height: series.getPane().getHeight() }
  }

  toSpot(x: number, y: number): Spot | null {
    const bars = this.#bars()
    const price = this.#chart?.series.coordinateToPrice(y)
    if (!bars || price == null) return null
    return { bar: (x - bars.start) / bars.width, price }
  }

  #bars() {
    const scale = this.#chart?.chart.timeScale()
    const start = scale?.logicalToCoordinate(0 as Logical)
    const far = scale?.logicalToCoordinate(FAR_BAR as Logical)
    if (start == null || far == null || far === start) return null
    return { start, width: (far - start) / FAR_BAR }
  }

  #trace(context: CanvasRenderingContext2D, stroke: Stroke) {
    const bars = this.#bars()
    if (!bars) return
    const points: { x: number; y: number }[] = []
    for (const { bar, price } of stroke) {
      const y = this.#chart?.series.priceToCoordinate(price)
      if (y == null) return
      points.push({ x: bars.start + bar * bars.width, y })
    }
    const last = points.at(-1)
    if (!last || points.length < 2) return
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
