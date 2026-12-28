import { Link } from '@tanstack/react-router'
import { useDeferredValue } from 'react'

import { useDailyCandlesIfAny } from '@/data/queries/candles'
import { useEtfProfileIfAny } from '@/data/queries/etf'
import { useCovered } from '@/data/queries/instruments'
import { useNewsAbout } from '@/data/queries/news'
import { explain } from '@/lib/glossary'
import { pageOf, typeWords, type CoveredInstrument } from '@/lib/market/instruments'
import { changeSinceStory, newsTiming, realNewsLinks, type NewsTiming } from '@/lib/market/news'
import { Change } from '@/ui-lib/common/change'
import { HelpTip } from '@/ui-lib/common/help-tip'
import { Panel } from '@/ui-lib/common/panel'
import { SectionBoundary } from '@/ui-lib/common/section-boundary'
import { cn } from '@/ui-lib/utils'

import { NEWS_SECTION } from './layout'
import { NewTabLink, StoriesSkeleton, StoryList, StoryRow } from './story'

const timings: Record<NewsTiming, string> = {
  before: 'Before the market opened',
  during: 'While the market was open',
  after: 'After the market closed',
  closed: 'On a day without trading',
}

/** The latest stories about an instrument, how far it moved since, and where to find real news. */
export function InstrumentNews({ instrument }: { instrument: CoveredInstrument }) {
  // Deferred, so the old stories stay visible until the new ones have loaded
  const shown = useDeferredValue(instrument)
  const isChanging = shown.symbol !== instrument.symbol
  const isStock = instrument.type === 'stock'
  const { one, noun } = typeWords[instrument.type]
  return (
    // Leaves room for the note that stays at the top of the page
    <div id={NEWS_SECTION} tabIndex={-1} className="grid scroll-mt-12 grid-cols-1 outline-none">
      <Panel
        title={`${one} news`}
        note={`With the ${isStock ? 'price move' : `move of the ${noun}`} since each story`}
        help={<HelpTip terms={isStock ? explain('sinceStory', 'filing') : explain('sinceStory')} />}
      >
        <SectionBoundary
          errorTitle="Couldn't load the news"
          skeleton={<StoriesSkeleton />}
          resetKey={shown.symbol}
        >
          <div
            aria-busy={isChanging}
            className={cn('transition-opacity', isChanging && 'opacity-50')}
          >
            <Stories instrument={shown} />
          </div>
        </SectionBoundary>
        {/* Outside the boundary, as they help most when the stories can't be loaded */}
        <RealNews instrument={instrument} />
      </Panel>
    </div>
  )
}

function Stories({ instrument: { symbol, market, type } }: { instrument: CoveredInstrument }) {
  const stories = useNewsAbout(symbol)
  const covered = useCovered(market)
  const candles = useDailyCandlesIfAny(symbol)
  return (
    <StoryList stories={stories}>
      {stories.map((story) => (
        <StoryRow
          key={story.id}
          story={story}
          market={market}
          about={covered
            .filter((item) => story.symbols.includes(item.symbol) && item.symbol !== symbol)
            .map((item) => (
              <Link
                key={item.symbol}
                {...pageOf(item)}
                className="rounded-sm text-primary underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {item.name}
              </Link>
            ))}
          aside={
            <div className="flex min-h-4 flex-wrap gap-x-2 text-xs text-muted-foreground sm:min-h-8 sm:w-48 sm:shrink-0 sm:flex-col sm:text-right">
              <span>{timings[newsTiming(story.publishedAt, market)]}</span>
              {/* The stories don't wait for the prices */}
              {candles && (
                <MoveSince
                  // A story about a company can be on the page of its index or fund
                  what={type === 'stock' ? 'Price' : typeWords[type].one}
                  ratio={changeSinceStory(candles, story.publishedAt, market)}
                />
              )}
            </div>
          }
        />
      ))}
    </StoryList>
  )
}

function MoveSince({ what, ratio }: { what: string; ratio: number | null }) {
  if (ratio === null) return <span>No trading since</span>
  return (
    <span>
      {what} since: <Change ratio={ratio} className="font-semibold" />
    </span>
  )
}

function RealNews({ instrument }: { instrument: CoveredInstrument }) {
  const { symbol, name, type } = instrument
  const profile = useEtfProfileIfAny(symbol, type === 'etf')
  return (
    <div className="grid gap-1 border-t px-4 py-2.5 text-xs text-secondary-foreground">
      <p>
        A story that came out before a move isn&apos;t always the reason for it.{' '}
        {type === 'index'
          ? 'Indices also move for no clear reason.'
          : 'Prices also move with the whole market, or for no clear reason.'}
      </p>
      <p className="flex flex-wrap gap-x-4 gap-y-1">
        <span>Real news about {name}:</span>
        {realNewsLinks(instrument, profile).map(({ label, url }) => (
          <NewTabLink key={label} href={url} className="text-primary">
            {label}
          </NewTabLink>
        ))}
      </p>
    </div>
  )
}
