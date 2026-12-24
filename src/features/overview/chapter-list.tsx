import { cn } from 'cn'

import { formatAxisTime } from '@/lib/format/times'
import type { Chapter } from '@/lib/market/day-story'
import type { Market } from '@/lib/schemas/market-data'
import { Change } from '@/ui-lib/common/change'

const openings = { up: 'Opened higher', down: 'Opened lower', flat: 'Opened little changed' }
const stretches = { up: 'Climbed', down: 'Fell', flat: 'Moved sideways' }

/** The stretches of the day, each with who moved the market. Choosing one plays from there. */
export function ChapterList({
  chapters,
  times,
  current,
  market,
  onChoose,
}: {
  chapters: Chapter[]
  times: number[]
  /** Which one is playing, if any */
  current?: number
  market: Market
  onChoose: (chapter: Chapter) => void
}) {
  const time = (i: number) => formatAxisTime(times[i]!, 'time', market)
  return (
    <ol className="flex snap-x gap-2 overflow-x-auto p-1">
      {chapters.map((chapter, i) => (
        <li key={i} className="flex min-w-52 flex-1 snap-start">
          <button
            type="button"
            aria-current={i === current ? 'step' : undefined}
            onClick={() => onChoose(chapter)}
            className={cn(
              'flex min-h-28 w-full flex-col gap-1 rounded-lg border bg-inset p-3 text-left text-sm outline-none hover:border-input focus-visible:ring-2 focus-visible:ring-ring',
              i === current && 'border-primary hover:border-primary',
            )}
          >
            <span className="font-mono text-xs text-muted-foreground">
              {i === 0 ? time(0) : `${time(chapter.from)}–${time(chapter.to)}`}
            </span>
            <span className="flex w-full flex-wrap items-baseline justify-between gap-x-2 font-semibold">
              {(i === 0 ? openings : stretches)[chapter.way]}
              <Change ratio={chapter.change} className="text-xs" />
            </span>
            <span className="text-xs text-secondary-foreground">
              <Reason chapter={chapter} />
            </span>
          </button>
        </li>
      ))}
    </ol>
  )
}

function Reason({ chapter: { way, sector, leader, against } }: { chapter: Chapter }) {
  if (way === 'flat' || !leader) return 'Rises and falls nearly cancelled each other out.'
  return (
    <>
      {sector} {way === 'up' ? 'lifted the market' : 'pulled the market down'} most, led by{' '}
      {leader.stock.name} (<Change ratio={leader.change} />
      ).
      {against && (
        <>
          {' '}
          {against.stock.name} (<Change ratio={against.change} />) went the other way.
        </>
      )}
    </>
  )
}
