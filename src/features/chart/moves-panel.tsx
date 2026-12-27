import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react'
import { useDeferredValue, useMemo, type ReactNode } from 'react'

import { useDailyHistories, useLiveCandles } from '@/data/queries/candles'
import { useEventSources } from '@/data/queries/events'
import { useIndices } from '@/data/queries/instruments'
import { formatPercent, formatPrice, formatShare } from '@/lib/format/numbers'
import { formatCandleTime, formatFinancialYear, formatStoryTime } from '@/lib/format/times'
import { explain } from '@/lib/glossary'
import { dayMoves, eventsByDay, type DayEvent, type DayMove } from '@/lib/market/day-events'
import { parseSymbol } from '@/lib/market/symbols'
import type { Market } from '@/lib/schemas/market-data'
import { Change } from '@/ui-lib/common/change'
import { HelpTip } from '@/ui-lib/common/help-tip'
import { Panel } from '@/ui-lib/common/panel'
import { SectionBoundary } from '@/ui-lib/common/section-boundary'
import { Button } from '@/ui-lib/primitives/button'
import { Skeleton } from '@/ui-lib/primitives/skeleton'
import { cn } from '@/ui-lib/utils'

import { eventLetters } from './event-marks'
import { besideMarket, summariseMove } from './move-words'

/** Enough for every day that can be shown */
const INDEX_CANDLES = 260
const tiles = 'grid grid-cols-1 gap-2 sm:grid-cols-3'

interface MovesPanelProps {
  symbol: string
  /** When the day to show opened. Null for the latest one. */
  day: number | null
  onDayChange: (day: number | null) => void
}

/** What is known about one trading day of a stock, without claiming to know the reason. */
export function MovesPanel({ symbol, day, onDayChange }: MovesPanelProps) {
  // Deferred, so the old day stays visible until the new stock has loaded
  const shown = useDeferredValue(symbol)
  const isChanging = shown !== symbol
  return (
    <Panel
      title="Why did it move?"
      help={<HelpTip terms={explain('unusualMove', 'eventMarks')} />}
      note="What is known about a day, not the reason"
    >
      <SectionBoundary
        errorTitle="Couldn't load the moves"
        skeleton={<MovesSkeleton />}
        resetKey={shown}
      >
        <div
          aria-busy={isChanging}
          className={cn('transition-opacity', isChanging && 'opacity-50')}
        >
          <Moves symbol={shown} day={isChanging ? null : day} onDayChange={onDayChange} />
        </div>
      </SectionBoundary>
    </Panel>
  )
}

const MovesSkeleton = () => (
  <div className="grid gap-3 p-4">
    <Skeleton className="h-8" />
    <Skeleton className="h-10" />
    <div className={tiles}>
      <Skeleton className="h-15" />
      <Skeleton className="h-15" />
      <Skeleton className="h-15" />
    </div>
    <Skeleton className="h-10" />
    <Skeleton className="h-16" />
  </div>
)

function Moves({ symbol, day, onDayChange }: MovesPanelProps) {
  const { market } = parseSymbol(symbol)
  const index = useIndices(market)[0]!
  const candles = useLiveCandles(symbol, '1D')
  const indexCandles = useDailyHistories([index.symbol], INDEX_CANDLES)[0]!
  const { stories, years, dividends, state } = useEventSources(symbol)
  const days = useMemo(() => dayMoves(candles), [candles])
  const events = useMemo(
    () => eventsByDay(days, { stories, years, dividends }, market),
    [days, dividends, market, stories, years],
  )
  const indexChanges = useMemo(
    () => new Map(dayMoves(indexCandles).map(({ time, change }) => [time, change])),
    [indexCandles],
  )

  const found = day === null ? -1 : days.findIndex(({ time }) => time === day)
  const place = found === -1 ? days.length - 1 : found
  const shown = days[place]
  if (!shown) return <p className="p-4 text-sm">There aren&apos;t enough prices yet.</p>

  const isMarked = ({ time, isUnusual }: DayMove) => isUnusual || events.has(time)
  const earlier = days.slice(0, place).findLast(isMarked)
  const later = days.slice(place + 1).find(isMarked)
  const latest = days.length - 1
  const indexChange = indexChanges.get(shown.time)
  // Results often come out after the close, and the hour isn't in the data
  const resultsBefore = events
    .get(days[place - 1]?.time ?? 0)
    ?.find(({ kind }) => kind === 'results')
  const oldestStory = Math.min(...stories.map(({ publishedAt }) => publishedAt))
  return (
    <div className="grid grid-cols-1 gap-3 p-4 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="mr-auto font-semibold" aria-live="polite">
          {formatCandleTime(shown.time, '1D', market)}
          {place === latest && (
            <span className="font-normal text-muted-foreground"> · Latest trading day</span>
          )}
        </h3>
        {place !== latest && (
          <Button variant="ghost" onClick={() => onDayChange(null)}>
            Latest day
          </Button>
        )}
        <Button
          variant="outline"
          aria-label="Earlier day with an event"
          disabled={!earlier}
          onClick={() => earlier && onDayChange(earlier.time)}
        >
          <ChevronLeftIcon />
          Earlier
        </Button>
        <Button
          variant="outline"
          aria-label="Later day with an event"
          disabled={!later}
          onClick={() => later && onDayChange(later.time)}
        >
          Later
          <ChevronRightIcon />
        </Button>
      </div>
      <p className="text-secondary-foreground">
        <strong className="font-semibold text-foreground">{summariseMove(shown)}</strong>{' '}
        {frequency(days, shown)}
      </p>
      <dl className={tiles}>
        <Tile name="This stock">
          <Change ratio={shown.change} />
        </Tile>
        <Tile name={`${index.name}, same day`}>
          {indexChange === undefined ? '–' : <Change ratio={indexChange} />}
        </Tile>
        <Tile name="Its usual move" help={<HelpTip terms={explain('ownMove')} />}>
          {shown.usual === null ? '–' : `±${formatPercent(shown.usual).slice(1)}`}
        </Tile>
      </dl>
      {shown.isUnusual && indexChange !== undefined && (
        <p className="text-secondary-foreground">{besideMarket(shown, index.name, indexChange)}</p>
      )}
      <WhatCameOut
        events={events.get(shown.time) ?? []}
        resultsBefore={resultsBefore?.kind === 'results' ? resultsBefore : undefined}
        close={candles.find(({ time }) => time === shown.time)?.close}
        state={state}
        storiesFrom={shown.time < oldestStory ? oldestStory : null}
        market={market}
      />
    </div>
  )
}

function frequency(days: DayMove[], { change, isUnusual }: DayMove) {
  if (!isUnusual) return null
  const asBig = days.filter((day) => Math.abs(day.change) >= Math.abs(change)).length
  return `A move at least this big, up or down, came on ${asBig} of the last ${days.length} trading days.`
}

const Tile = ({
  name,
  help,
  children,
}: {
  name: string
  help?: ReactNode
  children: ReactNode
}) => (
  <div className="rounded-lg border bg-inset px-3 py-2">
    <dt className="flex items-center gap-1 text-xs text-muted-foreground">
      {name}
      {help}
    </dt>
    <dd className="font-mono text-base font-semibold">{children}</dd>
  </div>
)

function WhatCameOut({
  events,
  resultsBefore,
  close,
  state,
  storiesFrom,
  market,
}: {
  events: DayEvent[]
  /** Those from the trading day before */
  resultsBefore: Extract<DayEvent, { kind: 'results' }> | undefined
  close: number | undefined
  state: 'loading' | 'failed' | 'complete'
  /** Since when there are stories, if the day is from before that */
  storiesFrom: number | null
  market: Market
}) {
  const isEmpty = events.length === 0 && !resultsBefore
  return (
    <section aria-label="What came out" className="grid gap-2 border-t pt-3">
      <h4 className="font-semibold">What came out around that day</h4>
      {!isEmpty && (
        <ul className="grid gap-2">
          {resultsBefore && (
            <Item kind="results">
              The results for {formatFinancialYear(resultsBefore.results.endDate)} came out the
              trading day before, perhaps after the market closed.
            </Item>
          )}
          {events.map((event) => (
            <EventItem
              key={event.kind === 'story' ? event.story.id : event.kind}
              event={event}
              close={close}
              market={market}
            />
          ))}
        </ul>
      )}
      <p className="text-xs text-muted-foreground">
        {state === 'loading' && 'Still looking for stories, results and dividends. '}
        {state === 'failed' && 'Some stories, results or dividends couldn’t be loaded. '}
        {state === 'complete' &&
          isEmpty &&
          (storiesFrom === null
            ? 'Tickwise knows of no story, yearly results or dividend. Many moves have no clear reason. '
            : 'Tickwise knows of no yearly results or dividend. ')}
        {storiesFrom !== null &&
          `Its stories only go back to ${formatCandleTime(storiesFrom, '1D', market)}, so there may have been news. `}
        {!isEmpty &&
          'Something that came out around the same time isn’t always the reason for a move.'}
      </p>
    </section>
  )
}

function EventItem({
  event,
  close,
  market,
}: {
  event: DayEvent
  close: number | undefined
  market: Market
}) {
  if (event.kind === 'results') {
    return (
      <Item kind="results">
        The results for {formatFinancialYear(event.results.endDate)} came out. The hour isn&apos;t
        known, so part of the move can be from before.
      </Item>
    )
  }
  if (event.kind === 'dividend') {
    const { amount } = event.dividend
    return (
      <Item kind="dividend">
        First day without the next dividend of{' '}
        <span className="font-mono">{formatPrice(amount, market)}</span> per share
        {close && `, which is ${formatShare(amount / close)} of the price`}. Prices tend to open
        lower by about that much.
      </Item>
    )
  }
  const { story, isBeforeOpen } = event
  return (
    <Item kind="story">
      “{story.title}”
      <span className="block text-xs text-muted-foreground">
        {story.isSample && 'Sample story, not real news · '}
        {story.source} · {formatStoryTime(story.publishedAt, market)} ·{' '}
        {isBeforeOpen
          ? 'Before the market opened'
          : 'While the market was open, so part of the move came first'}
      </span>
    </Item>
  )
}

const kindNames: Record<DayEvent['kind'], string> = {
  story: 'News',
  results: 'Results',
  dividend: 'Dividend',
}

const Item = ({ kind, children }: { kind: DayEvent['kind']; children: ReactNode }) => (
  <li className="flex gap-2.5">
    {/* The same letter as on the chart */}
    <span
      title={kindNames[kind]}
      className="grid size-5 shrink-0 place-content-center rounded-full border border-input font-mono text-xs"
    >
      <span aria-hidden>{eventLetters[kind]}</span>
      <span className="sr-only">{kindNames[kind]}: </span>
    </span>
    <p className="min-w-0 text-secondary-foreground">{children}</p>
  </li>
)
