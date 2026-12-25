import { useSuspenseQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { NewspaperIcon, PauseIcon, PlayIcon } from 'lucide-react'
import { useDeferredValue, useState } from 'react'

import { useMarketNews } from '@/data/queries/news'
import { stocksQuery } from '@/data/queries/stocks'
import { formatStoryTime } from '@/lib/format/times'
import { explain } from '@/lib/glossary'
import type { Market } from '@/lib/schemas/market-data'
import type { NewsStory } from '@/lib/schemas/news'
import { HelpTip } from '@/ui-lib/common/help-tip'
import { SectionBoundary } from '@/ui-lib/common/section-boundary'
import { Button } from '@/ui-lib/primitives/button'
import { Skeleton } from '@/ui-lib/primitives/skeleton'

import { NewTabLink, SampleLabel } from './story'
import { useMarquee } from './use-marquee'

/** The latest stories about a market and its companies, moving along in one line. */
export function MarketNews({ market }: { market: Market }) {
  // Deferred, so the old stories stay visible until those of a new market have loaded
  const shown = useDeferredValue(market)
  return (
    <section aria-label="Market news" className="border-b border-input bg-highlight text-sm">
      <div className="mx-auto flex min-h-10 max-w-[1360px] items-stretch md:px-6">
        <p className="flex shrink-0 items-center gap-2 bg-primary px-3 font-semibold text-primary-foreground sm:px-4">
          <NewspaperIcon aria-hidden className="size-4" />
          <span className="max-sm:sr-only">Market news</span>
        </p>
        <div className="min-w-0 flex-1">
          <SectionBoundary
            errorTitle="Couldn't load the news"
            skeleton={
              <div className="flex h-full items-center px-4">
                <Skeleton className="h-5 flex-1" />
              </div>
            }
            resetKey={shown}
          >
            {/* Another market starts with its newest story */}
            <Ticker key={shown} market={shown} />
          </SectionBoundary>
        </div>
      </div>
    </section>
  )
}

const prefersStill = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

function Ticker({ market }: { market: Market }) {
  const stories = useMarketNews(market)
  const [isPaused, setIsPaused] = useState(prefersStill)
  const { viewport, track, list, lists, holdHandlers } = useMarquee(isPaused)

  if (stories.length === 0) {
    return <p className="p-3 text-muted-foreground">There are no recent stories.</p>
  }
  return (
    <div className="flex h-full items-center">
      <div
        ref={viewport}
        {...holdHandlers}
        // Can also be scrolled by hand while it stands still
        className="relative min-w-0 flex-1 [scrollbar-width:none] self-stretch overflow-x-auto overflow-y-hidden mask-x-from-97%"
      >
        <div ref={track} className="flex h-full w-max">
          <ul ref={list} className="flex shrink-0">
            <Stories stories={stories} market={market} />
          </ul>
          {/* The first story follows the last one, so there is never a gap */}
          {Array.from({ length: lists - 1 }, (_, i) => (
            <ul key={i} aria-hidden className="flex shrink-0">
              <Stories stories={stories} market={market} isCopy />
            </ul>
          ))}
        </div>
      </div>
      <div className="flex items-center gap-1.5 self-stretch border-l border-input px-2">
        {stories.some(({ isSample }) => isSample) && <HelpTip terms={explain('sampleStory')} />}
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={isPaused ? 'Play the news' : 'Pause the news'}
          onClick={() => setIsPaused(!isPaused)}
        >
          {isPaused ? <PlayIcon /> : <PauseIcon />}
        </Button>
      </div>
    </div>
  )
}

function Stories({
  stories,
  market,
  isCopy = false,
}: {
  stories: NewsStory[]
  market: Market
  /** Hidden from screen readers and the Tab key, but still works with a mouse */
  isCopy?: boolean
}) {
  const { data: stocks } = useSuspenseQuery(stocksQuery(market))
  const tabIndex = isCopy ? -1 : undefined
  return stories.map(({ id, title, url, source, publishedAt, symbols, isSample }) => (
    <li key={id} className="flex items-center gap-2.5 border-r border-input px-5 whitespace-nowrap">
      {isSample && <SampleLabel />}
      <NewTabLink href={url} tabIndex={tabIndex} className="font-medium">
        {title}
      </NewTabLink>
      <span className="text-xs text-muted-foreground">
        {source}, <time>{formatStoryTime(publishedAt, market)}</time>
      </span>
      {stocks
        .filter(({ symbol }) => symbols.includes(symbol))
        .map(({ symbol, name }) => (
          <Link
            key={symbol}
            to="/stocks/$symbol"
            params={{ symbol }}
            tabIndex={tabIndex}
            className="rounded-sm text-xs text-primary underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {name}
          </Link>
        ))}
    </li>
  ))
}
