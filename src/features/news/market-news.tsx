import { useSuspenseQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'

import { useMarketNews } from '@/data/queries/news'
import { stocksQuery } from '@/data/queries/stocks'
import type { Market } from '@/lib/schemas/market-data'
import { Panel } from '@/ui-lib/common/panel'
import { SectionBoundary } from '@/ui-lib/common/section-boundary'

import { StoriesSkeleton, StoryList, StoryRow } from './story'

/** The latest stories about a market and its companies. */
export function MarketNews({ market }: { market: Market }) {
  return (
    <Panel title="Market news" note="Newest first">
      <SectionBoundary
        errorTitle="Couldn't load the news"
        skeleton={<StoriesSkeleton />}
        resetKey={market}
      >
        <Stories market={market} />
      </SectionBoundary>
    </Panel>
  )
}

function Stories({ market }: { market: Market }) {
  const stories = useMarketNews(market)
  const { data: stocks } = useSuspenseQuery(stocksQuery(market))
  return (
    <StoryList stories={stories}>
      {stories.map((story) => (
        <StoryRow
          key={story.id}
          story={story}
          market={market}
          about={stocks
            .filter(({ symbol }) => story.symbols.includes(symbol))
            .map(({ symbol, name }) => (
              <Link
                key={symbol}
                to="/stocks/$symbol"
                params={{ symbol }}
                className="rounded-sm text-primary underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {name}
              </Link>
            ))}
        />
      ))}
    </StoryList>
  )
}
