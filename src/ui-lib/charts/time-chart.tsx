import {
  CandlestickSeries,
  createChart,
  createSeriesMarkers,
  HistogramSeries,
  LineSeries,
  LineStyle,
  TickMarkType,
  type IChartApi,
  type IPriceLine,
  type ISeriesApi,
  type ISeriesMarkersPluginApi,
  type LogicalRange,
  type SeriesDataItemTypeMap,
  type SeriesMarker,
  type Time,
  type UTCTimestamp,
} from 'lightweight-charts'
import { useEffect, useImperativeHandle, useRef, type Ref } from 'react'

import { zoomView } from '@/lib/chart-zoom'
import type { DrawingTool, Ink, Stroke } from '@/lib/drawing'
import type { AxisUnit } from '@/lib/format/times'

import { BandDrawing, type Band } from './band'
import { useChartColors } from './colors'
import { StrokeLayer } from './stroke-layer'
import { StrokesDrawing } from './strokes'
import type { ChartControls } from './zoom-buttons'

export interface Bar {
  time: number
  open: number
  high: number
  low: number
  close: number
}

export interface Point {
  time: number
  /** `null` leaves a gap */
  value: number | null
  /** Of the line from here to the next point, or of this bar */
  colour?: string
}

/** A small sign at one bar. */
export interface Mark {
  /** Of a bar in the data */
  time: number
  side: 'above' | 'below'
  shape: 'arrowUp' | 'arrowDown' | 'circle' | 'square'
  colour: string
  text?: string
}

interface SeriesBase {
  id: string
  /** Name on the price axis, for the main series of a pane */
  title?: string
  /** From the top, starting at 0 */
  pane: number
  format: (value: number) => string
  /** Marks the latest value on the axis */
  showLast?: boolean
  /** Dashed horizontal lines. A title needs `showOnAxis`. */
  levels?: { value: number; colour: string; title?: string; showOnAxis?: boolean }[]
  /** A shaded range of values across the whole width */
  band?: Band
  /** Oldest first */
  marks?: Mark[]
}

export type ChartSeries = SeriesBase &
  (
    | { kind: 'candles'; data: Bar[]; up: string; down: string }
    | { kind: 'line'; data: Point[]; colour: string; width?: 1 | 2; dashed?: boolean }
    | { kind: 'histogram'; data: Point[]; colour: string }
  )

interface Drawn {
  api: ISeriesApi<'Candlestick' | 'Line' | 'Histogram'>
  data: (Bar | Point)[]
  levels: IPriceLine[]
  band: BandDrawing
  marks: ISeriesMarkersPluginApi<Time>
}

/** In pixels per bar. Closer together on phones, so a useful stretch of time fits. */
const barSpacing = (width: number) => (width < 500 ? 5 : 8)
/** In bars. Leaves room for the names on the axis. */
const RIGHT_OFFSET = 7
/** How much one press of a zoom button changes the size */
const ZOOM_STEP = 1.3

const definitions = {
  candles: CandlestickSeries,
  line: LineSeries,
  histogram: HistogramSeries,
} as const

const axisUnits: Record<TickMarkType, AxisUnit> = {
  [TickMarkType.Year]: 'year',
  [TickMarkType.Month]: 'month',
  [TickMarkType.DayOfMonth]: 'day',
  [TickMarkType.Time]: 'time',
  [TickMarkType.TimeWithSeconds]: 'time',
}

const toSeconds = (time: number) => (time / 1000) as UTCTimestamp
const toMilliseconds = (time: unknown) => (time as number) * 1000

function toItem(item: Bar | Point): SeriesDataItemTypeMap['Candlestick' | 'Line'] {
  const time = toSeconds(item.time)
  if ('open' in item) {
    const { open, high, low, close } = item
    return { time, open, high, low, close }
  }
  if (item.value === null) return { time }
  return item.colour ? { time, value: item.value, color: item.colour } : { time, value: item.value }
}

const toMarker = ({ time, side, colour, ...mark }: Mark): SeriesMarker<Time> => ({
  ...mark,
  time: toSeconds(time),
  position: side === 'above' ? 'aboveBar' : 'belowBar',
  color: colour,
})

function isSame(a: Bar | Point | undefined, b: Bar | Point | undefined) {
  if (a === b) return true
  if (!a || !b || a.time !== b.time) return false
  if ('open' in a && 'open' in b) {
    return a.open === b.open && a.high === b.high && a.low === b.low && a.close === b.close
  }
  return 'value' in a && 'value' in b && a.value === b.value && a.colour === b.colour
}

/** Sends only the last item when nothing before it changed, as on a live update. */
function setData(drawn: Drawn, next: (Bar | Point)[]) {
  const { api, data: previous } = drawn
  drawn.data = next
  const added = next.length - previous.length
  const isLive =
    previous.length > 0 &&
    (added === 0 || added === 1) &&
    next.every((item, i) => i >= previous.length - 1 || isSame(item, previous[i]))
  if (!isLive) {
    api.setData(next.map(toItem))
    return
  }
  next.slice(previous.length - 1).forEach((item, i) => {
    if (!isSame(item, previous[previous.length - 1 + i])) api.update(toItem(item))
  })
}

const seriesOptions = (series: ChartSeries) => {
  const base = {
    title: series.title ?? '',
    lastValueVisible: series.showLast ?? false,
    priceLineVisible: false,
    priceFormat: { type: 'custom' as const, formatter: series.format, minMove: 0.01 },
  }
  if (series.kind === 'candles') {
    const { up, down } = series
    return {
      ...base,
      upColor: up,
      downColor: down,
      wickUpColor: up,
      wickDownColor: down,
      borderVisible: false,
    }
  }
  if (series.kind === 'histogram') return { ...base, color: series.colour }
  return {
    ...base,
    color: series.colour,
    lineWidth: series.width ?? 2,
    lineStyle: series.dashed ? LineStyle.Dashed : LineStyle.Solid,
    crosshairMarkerVisible: false,
  }
}

function showLatest(chart: IChartApi) {
  const timeScale = chart.timeScale()
  timeScale.applyOptions({ barSpacing: barSpacing(chart.chartElement().clientWidth) })
  timeScale.scrollToPosition(RIGHT_OFFSET, false)
}

function zoom(chart: IChartApi, factor: number, bars: number) {
  const timeScale = chart.timeScale()
  const width = timeScale.width()
  if (width === 0 || bars === 0) return
  const { barSpacing, minBarSpacing } = timeScale.options()
  const view = { spacing: barSpacing, offset: timeScale.scrollPosition() }
  const next = zoomView(view, factor, width, {
    // Far enough to see everything, but not to shrink it into a corner
    min: Math.max(minBarSpacing, width / (bars + RIGHT_OFFSET)),
    max: width / 10,
  })
  timeScale.applyOptions({ barSpacing: next.spacing })
  timeScale.scrollToPosition(next.offset, false)
}

/**
 * Series over time in panes that share one time axis. Heavy: load it lazily. The pointer
 * zooms and scrolls it, unless `fitWithSpace` is set. Everything it draws needs to be available as text too.
 */
export function TimeChart({
  label,
  series,
  height,
  paneHeights,
  viewKey,
  fitWithSpace,
  formatAxisTime,
  formatTime,
  onHover,
  onPick,
  drawing,
  controls,
}: {
  /** Says in words what the chart shows, for screen readers */
  label: string
  series: ChartSeries[]
  /** In pixels, with the time axis */
  height: number
  /** Relative to each other, from the top */
  paneHeights: number[]
  /** What the chart is about. A new value scrolls it back to the latest data. */
  viewKey: string
  /**
   * Always shows all data, without zooming or scrolling. Leaves this many pixels free on the
   * right, for the names of the series.
   */
  fitWithSpace?: number
  formatAxisTime: (time: number, unit: AxisUnit) => string
  /** For the time under the pointer */
  formatTime: (time: number) => string
  /** Gets the time under the pointer, or null once it leaves */
  onHover: (time: number | null) => void
  /** Gets the time of a bar that is clicked or tapped, but not while a drawing tool is chosen */
  onPick?: (time: number) => void
  /** Lets the user draw over any pane. A chosen tool takes over dragging. */
  drawing?: {
    strokes: Stroke[]
    /** Colour of the next stroke */
    ink: Ink
    /** Null leaves the pointer to the chart */
    tool: DrawingTool | null
    onDraw: (stroke: Stroke) => void
  }
  /** For `ZoomButtons`. Not together with `fitWithSpace`. */
  controls?: Ref<ChartControls>
}) {
  const container = useRef<HTMLDivElement>(null)
  const chart = useRef<IChartApi>(undefined)
  const drawn = useRef(new Map<string, Drawn>())
  /** One for each pane, by the id of its first series */
  const pads = useRef(new Map<string, StrokesDrawing>())
  /** Which view is on screen, and where to scroll once new data is in */
  const shownView = useRef<string>(undefined)
  const nextRange = useRef<LogicalRange | 'latest'>(undefined)
  const hover = useRef(onHover)
  const pick = useRef(onPick)
  const colors = useChartColors()

  useEffect(() => {
    hover.current = onHover
    pick.current = onPick
  }, [onHover, onPick])

  useEffect(() => {
    const all = drawn.current
    const created = createChart(container.current!, {
      autoSize: true,
      layout: { panes: { enableResize: false } },
      // Dragging up or down on a phone scrolls the page
      handleScroll: { vertTouchDrag: false },
      timeScale: { rightOffset: RIGHT_OFFSET },
    })
    chart.current = created
    created.subscribeCrosshairMove(({ time }) => {
      hover.current(time === undefined ? null : toMilliseconds(time))
    })
    created.subscribeClick(({ time }) => {
      if (time !== undefined) pick.current?.(toMilliseconds(time))
    })
    return () => {
      all.clear()
      shownView.current = undefined
      chart.current = undefined
      created.remove()
    }
  }, [])

  useEffect(() => {
    chart.current?.applyOptions({
      layout: {
        background: { color: colors.background },
        textColor: colors.text,
        fontFamily: getComputedStyle(container.current!).fontFamily,
        fontSize: 11,
        panes: { separatorColor: colors.border },
      },
      grid: { vertLines: { visible: false }, horzLines: { color: colors.grid } },
      crosshair: {
        vertLine: { color: colors.text, labelBackgroundColor: colors.border },
        horzLine: { color: colors.text, labelBackgroundColor: colors.border },
      },
      rightPriceScale: { borderVisible: false, entireTextOnly: true },
      timeScale: { borderColor: colors.border },
    })
  }, [colors])

  useEffect(() => {
    chart.current?.applyOptions({
      localization: { timeFormatter: (time: unknown) => formatTime(toMilliseconds(time)) },
      timeScale: {
        timeVisible: true,
        tickMarkFormatter: (time: unknown, type: TickMarkType) =>
          formatAxisTime(toMilliseconds(time), axisUnits[type]),
      },
    })
  }, [formatAxisTime, formatTime])

  const isFitted = fitWithSpace !== undefined
  useEffect(() => {
    if (!isFitted) return
    const current = chart.current!
    current.applyOptions({
      handleScroll: false,
      handleScale: false,
      // Lets thousands of points fit on a phone
      timeScale: { minBarSpacing: 0.01, rightOffsetPixels: fitWithSpace },
    })
    const observer = new ResizeObserver(() => current.timeScale().fitContent())
    observer.observe(container.current!)
    return () => observer.disconnect()
  }, [isFitted, fitWithSpace])

  // Panes disappear with their last series, so start over when the set of series changes
  const structure = series.map(({ id, kind, pane }) => `${id} ${kind} ${pane}`).join()
  const parts = useRef(series)
  useEffect(() => {
    parts.current = series
  }, [series])

  useEffect(() => {
    const current = chart.current!
    const all = drawn.current
    nextRange.current =
      shownView.current === viewKey
        ? (current.timeScale().getVisibleLogicalRange() ?? 'latest')
        : 'latest'
    shownView.current = viewKey
    all.forEach(({ api }) => current.removeSeries(api))
    all.clear()
    pads.current.clear()
    const panes = new Set<number>()
    for (const { id, kind, pane } of parts.current) {
      const api = current.addSeries(definitions[kind], {}, pane)
      const band = new BandDrawing()
      api.attachPrimitive(band)
      if (!panes.has(pane)) {
        panes.add(pane)
        const pad = new StrokesDrawing()
        api.attachPrimitive(pad)
        pads.current.set(id, pad)
      }
      all.set(id, { api, data: [], levels: [], band, marks: createSeriesMarkers(api, []) })
    }
  }, [structure, viewKey])

  useEffect(() => {
    const current = chart.current!
    for (const item of series) {
      const target = drawn.current.get(item.id)
      if (!target) continue
      target.api.applyOptions(seriesOptions(item))
      setData(target, item.data)
      target.band.show(item.band, item.data.length - 1)
      target.marks.setMarkers((item.marks ?? []).map(toMarker))
      target.levels.forEach((line) => target.api.removePriceLine(line))
      target.levels = (item.levels ?? []).map(({ value, colour, title = '', showOnAxis = false }) =>
        target.api.createPriceLine({
          price: value,
          color: colour,
          title,
          lineWidth: 1,
          lineStyle: LineStyle.Dashed,
          axisLabelVisible: showOnAxis,
        }),
      )
    }
    if (isFitted) {
      current.timeScale().fitContent()
    } else if (nextRange.current === 'latest') {
      showLatest(current)
    } else if (nextRange.current) {
      current.timeScale().setVisibleLogicalRange(nextRange.current)
    }
    nextRange.current = undefined
  }, [series, structure, viewKey, isFitted])

  useImperativeHandle(controls, () => {
    const zoomBy = (factor: number) => {
      const bars = Math.max(0, ...[...drawn.current.values()].map(({ data }) => data.length))
      if (chart.current) zoom(chart.current, factor, bars)
    }
    return {
      zoomIn: () => zoomBy(ZOOM_STEP),
      zoomOut: () => zoomBy(1 / ZOOM_STEP),
      reset: () => {
        if (!chart.current) return
        showLatest(chart.current)
        // Dragging a price axis stretches it, and stops it from following the prices
        drawn.current.forEach(({ api }) => api.priceScale().applyOptions({ autoScale: true }))
      },
    }
  }, [])

  const strokes = drawing?.strokes
  const canDraw = strokes !== undefined
  useEffect(() => {
    if (!canDraw) return
    const times = new Set(series.flatMap(({ data }) => data.map(({ time }) => time)))
    const sorted = [...times].sort((a, b) => a - b)
    pads.current.forEach((pad) => pad.setTimes(sorted))
  }, [canDraw, series, structure, viewKey])
  useEffect(() => {
    if (!strokes) return
    pads.current.forEach((pad, id) =>
      pad.show(
        strokes.filter(({ on }) => on === id),
        colors,
      ),
    )
  }, [strokes, colors, structure, viewKey])

  const heights = paneHeights.join()
  useEffect(() => {
    const wanted = heights.split(',').map(Number)
    chart.current?.panes().forEach((pane, i) => pane.setStretchFactor(wanted[i] ?? 1))
  }, [heights, structure, viewKey])

  return (
    <div className="relative isolate">
      <div
        ref={container}
        role="img"
        aria-label={label}
        // A plus sign, unlike the pen of the drawing tools
        className={drawing && 'cursor-crosshair'}
        style={{ height }}
      />
      {drawing?.tool && (
        <StrokeLayer
          chart={chart}
          pads={pads}
          tool={drawing.tool}
          ink={drawing.ink}
          onDraw={drawing.onDraw}
        />
      )}
    </div>
  )
}
