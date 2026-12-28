import { ArrowDownIcon, ArrowUpIcon, MinusIcon } from 'lucide-react'
import { useDeferredValue, useMemo } from 'react'

import { useLiveCandles } from '@/data/queries/candles'
import { explain } from '@/lib/glossary'
import { indicators, isAvailable } from '@/lib/indicators/catalogue'
import { leaning, readIndicator, type Reading } from '@/lib/indicators/readings'
import { parseSymbol } from '@/lib/market/symbols'
import type { IndicatorId } from '@/lib/schemas/chart'
import type { Timeframe } from '@/lib/schemas/market-data'
import { currentSetup, useChartStore } from '@/stores/chart'
import { usePreferences, type Level } from '@/stores/preferences'
import { HelpTip } from '@/ui-lib/common/help-tip'
import { Panel } from '@/ui-lib/common/panel'
import { SectionBoundary } from '@/ui-lib/common/section-boundary'
import { Skeleton } from '@/ui-lib/primitives/skeleton'
import { cn } from '@/ui-lib/utils'

import { putInWords } from './reading-words'

/** What the indicators on the chart say right now, in plain words. */
export function ReadingsPanel({
  symbol,
  hasVolume = true,
}: {
  symbol: string
  /** False for an index */
  hasVolume?: boolean
}) {
  const setup = useChartStore(currentSetup)
  // Deferred, so the old readings stay visible until the new candles have loaded
  const shownSymbol = useDeferredValue(symbol)
  const { timeframe, indicators: chosen } = useDeferredValue(setup)
  const isChanging = shownSymbol !== symbol || timeframe !== setup.timeframe
  const shown = chosen.filter((id) => isAvailable(id, timeframe, hasVolume))
  return (
    <Panel
      title="In plain words"
      help={<HelpTip terms={explain('indicator')} />}
      note="What the indicators on your chart say now"
    >
      {shown.length === 0 ? (
        <p className="p-4 text-sm text-secondary-foreground">
          There are no indicators on the chart. Add some with the Indicators button to read here
          what they say.
        </p>
      ) : (
        <SectionBoundary
          errorTitle="Couldn't load the readings"
          skeleton={<ReadingsSkeleton count={shown.length} />}
          resetKey={`${shownSymbol} ${timeframe}`}
        >
          <div
            aria-busy={isChanging}
            className={cn('transition-opacity', isChanging && 'opacity-50')}
          >
            <Readings symbol={shownSymbol} timeframe={timeframe} shown={shown} />
          </div>
        </SectionBoundary>
      )}
    </Panel>
  )
}

const itemHeight: Record<Level, string> = { beginner: 'min-h-[6.5rem]', pro: 'min-h-[4.25rem]' }
const list = 'grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3'
const summaryHeight: Record<Level, string> = { beginner: 'min-h-10', pro: 'min-h-5' }

function ReadingsSkeleton({ count }: { count: number }) {
  const level = usePreferences((state) => state.level)
  return (
    <div className="grid gap-3 p-4">
      <Skeleton className={summaryHeight[level]} />
      <div className={list}>
        {Array.from({ length: count }, (_, i) => (
          <Skeleton key={i} className={itemHeight[level]} />
        ))}
      </div>
    </div>
  )
}

function Readings({
  symbol,
  timeframe,
  shown,
}: {
  symbol: string
  timeframe: Timeframe
  shown: IndicatorId[]
}) {
  const candles = useLiveCandles(symbol, timeframe)
  const level = usePreferences((state) => state.level)
  const { market } = parseSymbol(symbol)
  const readings = useMemo(
    () => shown.map((id) => ({ id, reading: readIndicator(id, candles, market) })),
    [candles, market, shown],
  )
  return (
    <div className="grid gap-3 p-4 text-sm">
      <p className={cn('text-secondary-foreground', summaryHeight[level])}>
        <strong className="font-semibold text-foreground">
          {summarise(readings.flatMap(({ reading }) => reading ?? []))}
        </strong>
        {level === 'beginner' &&
          ' All of them are worked out from the same past prices, so several that agree are not separate proof. None of them knows what comes next.'}
      </p>
      <ul className={list}>
        {readings.map(({ id, reading }) => (
          <Item key={id} id={id} reading={reading} timeframe={timeframe} level={level} />
        ))}
      </ul>
    </div>
  )
}

/** Counts the readings that point somewhere, without turning them into a verdict. */
function summarise(readings: Reading[]) {
  const ways = readings.map(leaning)
  const up = ways.filter((way) => way === 'up').length
  const down = ways.filter((way) => way === 'down').length
  if (ways.length === 1 && up + down === 1) return `It points ${up ? 'up' : 'down'}.`
  if (up + down === 0) return 'None of these points up or down.'
  if (down === 0) return `${up} of ${ways.length} ${up === 1 ? 'points' : 'point'} up, none down.`
  if (up === 0) return `${down} of ${ways.length} ${down === 1 ? 'points' : 'point'} down, none up.`
  return `They disagree: ${up} ${up === 1 ? 'points' : 'point'} up and ${down} down.`
}

const marks = {
  up: { icon: ArrowUpIcon, colour: 'text-up', label: 'Points up' },
  down: { icon: ArrowDownIcon, colour: 'text-down', label: 'Points down' },
  neither: { icon: MinusIcon, colour: 'text-muted-foreground', label: 'No direction' },
}

function Item({
  id,
  reading,
  timeframe,
  level,
}: {
  id: IndicatorId
  reading: Reading | null
  timeframe: Timeframe
  level: Level
}) {
  const { name, term } = indicators[id]
  const words = reading && putInWords(id, reading, timeframe)
  const { icon: Icon, colour, label } = marks[reading ? leaning(reading) : 'neither']
  return (
    <li
      className={cn(
        'grid content-start gap-1 rounded-lg border bg-inset px-3 py-2.5 text-xs',
        itemHeight[level],
      )}
    >
      <div className="flex items-center gap-1 text-muted-foreground">
        <h3>{name}</h3>
        <HelpTip terms={explain(term)} />
        {reading && (
          <span className={cn('ml-auto flex items-center gap-1', colour)}>
            <Icon aria-hidden className="size-3.5" />
            {label}
          </span>
        )}
      </div>
      <p className="text-sm font-semibold">{words?.says ?? 'Needs more history'}</p>
      {words && (
        <p className="text-secondary-foreground">
          {level === 'beginner' ? words.means : words.figures}
        </p>
      )}
    </li>
  )
}
