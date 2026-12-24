import { useSuspenseQuery } from '@tanstack/react-query'
import { PauseIcon, PlayIcon } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

import { useMarketDay } from '@/data/queries/day'
import { useMarketQuotes } from '@/data/queries/market-quotes'
import { stocksQuery } from '@/data/queries/stocks'
import { formatAmount, formatPrice } from '@/lib/format/numbers'
import { formatAxisTime } from '@/lib/format/times'
import { explain } from '@/lib/glossary'
import { moveLimit, tellDay, type Chapter, type Shape } from '@/lib/market/day-story'
import { markets } from '@/lib/market/markets'
import { companyValue, dayChange } from '@/lib/market/overview'
import type { Market } from '@/lib/schemas/market-data'
import { Change } from '@/ui-lib/common/change'
import { HelpTip } from '@/ui-lib/common/help-tip'
import { Panel } from '@/ui-lib/common/panel'
import { SectionBoundary } from '@/ui-lib/common/section-boundary'
import { Button } from '@/ui-lib/primitives/button'
import { Skeleton } from '@/ui-lib/primitives/skeleton'

import { BubbleField, type BubbleRow } from './bubble-field'
import { ChapterList } from './chapter-list'
import { DayTimeline } from './day-timeline'

/** Five minutes of the day take this long, so a whole day plays in about 25 seconds. */
const STEP_TIME = 320
const LIVE_STEP_TIME = 700

const headlines: Record<Shape, string> = {
  flat: 'Hardly any change since the previous close',
  recovered: 'Down first, then a recovery',
  gaveUp: 'Up first, then the gains were lost',
  upNearHigh: 'Up, and close to the best of the day',
  upOffHigh: 'Up, but well below the best of the day',
  downNearLow: 'Down, and close to the worst of the day',
  downOffLow: 'Down, but well above the worst of the day',
}

/** The trading day as a short film: what moved, when the market turned, and who moved it. */
export function DayStory({ market }: { market: Market }) {
  return (
    <Panel
      title="Day Story"
      note="Left: falling. Right: rising. Size: company value."
      help={<HelpTip terms={explain('dayStory', 'bubbles', 'previousClose')} />}
    >
      <SectionBoundary
        errorTitle="Couldn't load the story of the day"
        skeleton={<StorySkeleton />}
        resetKey={market}
      >
        {/* Another market is another story, so it starts afresh */}
        <Story key={market} market={market} />
      </SectionBoundary>
    </Panel>
  )
}

function Story({ market }: { market: Market }) {
  const quoted = useMarketQuotes(market)
  const { data: stocks } = useSuspenseQuery(stocksQuery(market))
  const day = useMarketDay(market)
  const [playing, setPlaying] = useState(false)
  /** A moment of the day, or null for the latest prices */
  const [moment, setMoment] = useState<number | null>(null)
  const [activeSymbol, setActiveSymbol] = useState<string>()

  const last = day.times.length - 1
  const position = Math.min(moment ?? last, last)

  useEffect(() => {
    if (!playing) return
    const timer = setTimeout(() => {
      if (position < last) return setMoment(position + 1)
      setPlaying(false)
      setMoment(null)
    }, STEP_TIME)
    return () => clearTimeout(timer)
  }, [playing, position, last])

  const { line, chapters, shape } = useMemo(() => tellDay(stocks, day), [stocks, day])
  const past = useMemo(() => new Map(day.stocks.map((stock) => [stock.symbol, stock])), [day])

  const rows = quoted.map((row): BubbleRow => {
    const { stock, quote } = row
    const history = past.get(stock.symbol)
    const size = companyValue(row)
    if (moment === null || !history) {
      return { stock, size, price: quote.price, move: dayChange(quote) }
    }
    const price = history.prices[position]!
    return { stock, size, price, move: price / history.previousClose - 1 }
  })
  const active = rows.find(({ stock }) => stock.symbol === activeSymbol)
  // The same scale all day, or the axis would change while it plays
  const limit = moveLimit([
    ...quoted.map(({ quote }) => dayChange(quote)),
    ...day.stocks.flatMap(({ prices, previousClose }) =>
      prices.map((price) => price / previousClose - 1),
    ),
  ])
  const current =
    moment === null
      ? undefined
      : position === 0
        ? 0
        : chapters.findIndex(({ to }, i) => i > 0 && position <= to)

  const playFrom = (start: number) => {
    setMoment(start)
    setPlaying(true)
  }
  const seek = (to: number) => {
    setPlaying(false)
    setMoment(to)
  }
  const togglePlaying = () => {
    if (playing) setPlaying(false)
    else playFrom(moment === null || position === last ? 0 : position)
  }

  return (
    <>
      <div className="flex min-h-14 flex-wrap items-center gap-x-4 gap-y-2 border-b px-4 py-2">
        <Button onClick={togglePlaying} disabled={last === 0}>
          {playing ? <PauseIcon /> : <PlayIcon />}
          {playing ? 'Pause' : moment === null ? 'Play the day' : 'Play on'}
        </Button>
        {moment === null ? (
          <p className="font-semibold">{headlines[shape]}</p>
        ) : (
          <>
            <p className="font-mono text-lg font-semibold">
              {formatAxisTime(day.times[position]!, 'time', market)}{' '}
              <span className="text-xs font-normal text-muted-foreground">
                {markets[market].zoneLabel}
              </span>
            </p>
            <Button variant="outline" onClick={() => (setPlaying(false), setMoment(null))}>
              Back to latest
            </Button>
          </>
        )}
        <p className="ml-auto text-sm text-muted-foreground">
          All {rows.length} stocks together <Change ratio={line[position]!} />
        </p>
      </div>
      <BubbleField
        rows={rows}
        limit={limit}
        stepTime={playing ? STEP_TIME : LIVE_STEP_TIME}
        active={active}
        onActivate={setActiveSymbol}
      />
      <div className="flex min-h-14 flex-wrap items-center gap-x-3 border-y px-4 py-2 text-sm sm:min-h-11">
        {active ? (
          <>
            <span className="font-semibold">{active.stock.name}</span>
            <span className="font-mono">{formatPrice(active.price, market)}</span>
            <Change ratio={active.move} />
            <span className="text-muted-foreground">
              {active.stock.sector}, worth{' '}
              {formatAmount(active.stock.sharesOutstanding * active.price, market)}
            </span>
          </>
        ) : (
          <span className="text-muted-foreground">
            Point at a bubble to see the company and its sector. Select it to open the stock.
          </span>
        )}
      </div>
      <div className="grid grid-cols-1 gap-2 p-3">
        <DayTimeline
          line={line}
          times={day.times}
          turns={chapters.slice(1, -1).map(({ to }) => to)}
          position={position}
          market={market}
          onSeek={seek}
        />
        <ChapterList
          chapters={chapters}
          times={day.times}
          current={current}
          market={market}
          onChoose={({ from }: Chapter) => playFrom(from)}
        />
      </div>
    </>
  )
}

function StorySkeleton() {
  return (
    <>
      <div className="flex min-h-14 items-center gap-4 border-b px-4">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-5 w-48" />
      </div>
      <div className="h-88 p-2">
        <Skeleton className="h-full" />
      </div>
      <div className="flex min-h-14 items-center border-y px-4 sm:min-h-11">
        <Skeleton className="h-5 w-72 max-w-full" />
      </div>
      <div className="grid grid-cols-1 gap-2 p-3">
        <Skeleton className="h-23" />
        <div className="flex gap-2 overflow-hidden p-1">
          {[0, 1, 2, 3].map((chapter) => (
            <Skeleton key={chapter} className="h-28 min-w-52 flex-1" />
          ))}
        </div>
      </div>
    </>
  )
}
