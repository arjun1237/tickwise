import { useSuspenseQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { ArrowDownIcon, Building2Icon, NewspaperIcon, PauseIcon, PlayIcon } from 'lucide-react'
import { useDeferredValue, useState } from 'react'

import { useCompanyNews, useMarketNews } from '@/data/queries/news'
import { stocksQuery } from '@/data/queries/stocks'
import { formatStoryTime } from '@/lib/format/times'
import { explain } from '@/lib/glossary'
import type { Market } from '@/lib/schemas/market-data'
import type { NewsStory } from '@/lib/schemas/news'
import { HelpTip } from '@/ui-lib/common/help-tip'
import { SectionBoundary } from '@/ui-lib/common/section-boundary'
import { Button } from '@/ui-lib/primitives/button'
import { Skeleton } from '@/ui-lib/primitives/skeleton'
import { cn } from '@/ui-lib/utils'

import { NEWS_SECTION } from './layout'
import { NewTabLink, SampleLabel } from './story'
import { useMarquee } from './use-marquee'

interface NewsBannerProps {
  market: Market
  /** For news about one company instead of the whole market */
  symbol?: string
}

/** The latest stories about a market or a company, moving along in one line. */
export function NewsBanner(props: NewsBannerProps) {
  // Deferred, so the old stories stay visible until those of a new page have loaded
  const market = useDeferredValue(props.market)
  const symbol = useDeferredValue(props.symbol)
  const title = symbol ? 'Stock news' : 'Market news'
  const Icon = symbol ? Building2Icon : NewspaperIcon
  const subject = symbol ?? market
  return (
    <section
      // The section on the stock page is called "Stock news" too
      aria-label={`${title} headlines`}
      className="border-b border-input bg-highlight text-sm"
    >
      <div className="mx-auto flex min-h-10 max-w-[1360px] items-stretch md:px-6">
        <p
          className={cn(
            'flex shrink-0 items-center gap-2 px-3 font-semibold sm:px-4',
            symbol ? 'bg-company text-company-foreground' : 'bg-primary text-primary-foreground',
          )}
        >
          <Icon aria-hidden className="size-4" />
          <span className="max-sm:sr-only">{title}</span>
        </p>
        <div className="min-w-0 flex-1">
          <SectionBoundary
            errorTitle="Couldn't load the news"
            skeleton={
              <div className="flex h-full items-center px-4">
                <Skeleton className="h-5 flex-1" />
              </div>
            }
            resetKey={subject}
          >
            {/* Another subject starts with its newest story */}
            {symbol ? (
              <StockStories key={subject} symbol={symbol} market={market} />
            ) : (
              <MarketStories key={subject} market={market} />
            )}
          </SectionBoundary>
        </div>
      </div>
    </section>
  )
}

function MarketStories({ market }: { market: Market }) {
  const stories = useMarketNews(market)
  if (stories.length === 0) return <NoStories />
  return <Ticker stories={stories} market={market} />
}

function StockStories({ symbol, market }: { symbol: string; market: Market }) {
  const { data: stocks } = useSuspenseQuery(stocksQuery(market))
  // Asking for the news of a stock that isn't covered would be an error
  if (!stocks.some((stock) => stock.symbol === symbol)) return <NoStories />
  return <CompanyStories symbol={symbol} market={market} />
}

function CompanyStories({ symbol, market }: { symbol: string; market: Market }) {
  const stories = useCompanyNews(symbol)
  if (stories.length === 0) return <NoStories />
  return <Ticker stories={stories} market={market} symbol={symbol} />
}

const NoStories = () => <p className="p-2.5 text-muted-foreground">There are no recent stories.</p>

const prefersStill = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// Not a link to an anchor: the router doesn't scroll again if the address already ends in it
function goToAllNews() {
  const section = document.getElementById(NEWS_SECTION)
  section?.scrollIntoView({ behavior: prefersStill() ? 'instant' : 'smooth' })
  // The keyboard goes on from there
  section?.focus({ preventScroll: true })
}

function Ticker({
  stories,
  market,
  symbol,
}: {
  /** At least one */
  stories: NewsStory[]
  market: Market
  /** The company of the page, if all stories are about it */
  symbol?: string
}) {
  const [isPaused, setIsPaused] = useState(prefersStill)
  const { viewport, track, list, lists, holdHandlers } = useMarquee(isPaused)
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
            <Stories stories={stories} market={market} pageSymbol={symbol} />
          </ul>
          {/* The first story follows the last one, so there is never a gap */}
          {Array.from({ length: lists - 1 }, (_, i) => (
            <ul key={i} aria-hidden className="flex shrink-0">
              <Stories stories={stories} market={market} pageSymbol={symbol} isCopy />
            </ul>
          ))}
        </div>
      </div>
      <div className="flex items-center gap-1.5 self-stretch border-l border-input px-2">
        {symbol && (
          <button
            type="button"
            onClick={goToAllNews}
            className="flex items-center gap-1 rounded-sm px-1 text-xs whitespace-nowrap text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="max-sm:sr-only">All news</span>
            <ArrowDownIcon aria-hidden className="size-3.5" />
          </button>
        )}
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
  pageSymbol,
  isCopy = false,
}: {
  stories: NewsStory[]
  market: Market
  /** Its page is open, so it needs no link */
  pageSymbol?: string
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
        .filter(({ symbol }) => symbols.includes(symbol) && symbol !== pageSymbol)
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
