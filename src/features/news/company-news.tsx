import { useDeferredValue } from 'react'

import { useDailyCandlesIfAny } from '@/data/queries/candles'
import { useCompanyNews } from '@/data/queries/news'
import { explain } from '@/lib/glossary'
import { changeSinceStory, newsTiming, realNewsLinks, type NewsTiming } from '@/lib/market/news'
import type { Stock } from '@/lib/schemas/market-data'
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

/** The latest stories about a company, what its price did since, and where to find real news. */
export function CompanyNews({ stock }: { stock: Stock }) {
  // Deferred, so the old stories stay visible until the new ones have loaded
  const shown = useDeferredValue(stock)
  const isChanging = shown.symbol !== stock.symbol
  return (
    // Leaves room for the note that stays at the top of the page
    <div id={NEWS_SECTION} tabIndex={-1} className="grid scroll-mt-12 grid-cols-1 outline-none">
      <Panel
        title="Stock news"
        note="With the price move since each story"
        help={<HelpTip terms={explain('sinceStory', 'filing')} />}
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
            <Stories stock={shown} />
          </div>
        </SectionBoundary>
        {/* Outside the boundary, as they help most when the stories can't be loaded */}
        <RealNews stock={stock} />
      </Panel>
    </div>
  )
}

function Stories({ stock: { symbol, market } }: { stock: Stock }) {
  const stories = useCompanyNews(symbol)
  const candles = useDailyCandlesIfAny(symbol)
  return (
    <StoryList stories={stories}>
      {stories.map((story) => (
        <StoryRow
          key={story.id}
          story={story}
          market={market}
          aside={
            <div className="flex min-h-4 flex-wrap gap-x-2 text-xs text-muted-foreground sm:min-h-8 sm:w-48 sm:shrink-0 sm:flex-col sm:text-right">
              <span>{timings[newsTiming(story.publishedAt, market)]}</span>
              {/* The stories don't wait for the prices */}
              {candles && (
                <PriceSince ratio={changeSinceStory(candles, story.publishedAt, market)} />
              )}
            </div>
          }
        />
      ))}
    </StoryList>
  )
}

function PriceSince({ ratio }: { ratio: number | null }) {
  if (ratio === null) return <span>No trading since</span>
  return (
    <span>
      Price since: <Change ratio={ratio} className="font-semibold" />
    </span>
  )
}

function RealNews({ stock }: { stock: Stock }) {
  const { search, filings } = realNewsLinks(stock)
  return (
    <div className="grid gap-1 border-t px-4 py-2.5 text-xs text-secondary-foreground">
      <p>
        A story that came out before a move isn&apos;t always the reason for it. Prices also move
        with the whole market, or for no clear reason.
      </p>
      <p className="flex flex-wrap gap-x-4 gap-y-1">
        <span>Real news about {stock.name}:</span>
        <NewTabLink href={search.url} className="text-primary">
          {search.site}
        </NewTabLink>
        <NewTabLink href={filings.url} className="text-primary">
          Official filings at {filings.site}
        </NewTabLink>
      </p>
    </div>
  )
}
