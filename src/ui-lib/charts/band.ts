import type {
  AutoscaleInfo,
  IPrimitivePaneView,
  ISeriesPrimitive,
  Logical,
  SeriesAttachedParameter,
  Time,
} from 'lightweight-charts'

/** A shaded range of values. */
export interface Band {
  from: number
  to: number
  colour: string
  /** Written at its left edge */
  label: string
  /** Values that have to be in view while the latest data is */
  fit?: { low: number; high: number }
}

const LABEL_HEIGHT = 16
const LABEL_GAP = 8

/** Draws a band behind a series, as Lightweight Charts has none of its own. */
export class BandDrawing implements ISeriesPrimitive<Time> {
  #band: Band | undefined
  /** Position of the latest data */
  #last = 0
  #chart: SeriesAttachedParameter<Time> | undefined

  readonly #area: IPrimitivePaneView = {
    zOrder: () => 'bottom',
    renderer: () => ({
      draw: (target) =>
        target.useMediaCoordinateSpace(({ context, mediaSize: { width } }) => {
          const place = this.#place()
          if (!place) return
          context.fillStyle = place.colour
          context.globalAlpha = 0.16
          context.fillRect(0, place.top, width, place.height)
        }),
    }),
  }

  // On top, so candles don't hide the text
  readonly #label: IPrimitivePaneView = {
    zOrder: () => 'top',
    renderer: () => ({
      draw: (target) =>
        target.useMediaCoordinateSpace(({ context }) => {
          const place = this.#place()
          if (!place || !this.#chart) return
          const { fontFamily, background } = this.#chart.chart.options().layout
          context.font = `600 11px ${fontFamily}`
          const width = context.measureText(place.label).width + 10
          const top = place.top + place.height + 2
          if ('color' in background) {
            context.globalAlpha = 0.8
            context.fillStyle = background.color
            context.fillRect(LABEL_GAP, top, width, LABEL_HEIGHT)
          }
          context.globalAlpha = 1
          context.fillStyle = place.colour
          context.textBaseline = 'middle'
          context.fillText(place.label, LABEL_GAP + 5, top + LABEL_HEIGHT / 2)
        }),
    }),
  }

  readonly #views = [this.#area, this.#label]

  attached(chart: SeriesAttachedParameter<Time>) {
    this.#chart = chart
  }

  detached() {
    this.#chart = undefined
  }

  /** Changes the band, or removes it. `last` is the position of the latest data. */
  show(band: Band | undefined, last: number) {
    this.#band = band
    this.#last = last
    this.#chart?.requestUpdate()
  }

  paneViews() {
    return this.#views
  }

  autoscaleInfo(_: Logical, end: Logical): AutoscaleInfo | null {
    const fit = this.#band?.fit
    if (!fit || end < this.#last) return null
    return { priceRange: { minValue: fit.low, maxValue: fit.high } }
  }

  /** In pixels from the top. A narrow band stays visible. */
  #place() {
    const { from, to, colour, label } = this.#band ?? {}
    if (from === undefined || to === undefined || !colour || !label) return null
    const top = this.#chart?.series.priceToCoordinate(to)
    const bottom = this.#chart?.series.priceToCoordinate(from)
    if (top == null || bottom == null) return null
    return { top, height: Math.max(2, bottom - top), colour, label }
  }
}
