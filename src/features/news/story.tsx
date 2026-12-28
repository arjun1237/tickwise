import { ExternalLinkIcon } from 'lucide-react'
import type { ReactNode } from 'react'

import { formatStoryTime } from '@/lib/format/times'
import type { Market } from '@/lib/schemas/market-data'
import type { NewsStory } from '@/lib/schemas/news'
import { Skeleton } from '@/ui-lib/primitives/skeleton'
import { cn } from '@/ui-lib/utils'

/** As many as the server sends for a page */
const STORIES = 5

const rowLayout = 'flex flex-col gap-x-6 gap-y-1 px-4 py-2.5 sm:flex-row sm:items-center'

/** A link that keeps this page open and doesn't tell the other site where the visitor was. */
export function NewTabLink({
  href,
  className,
  tabIndex,
  children,
}: {
  href: string
  tabIndex?: number
  className?: string
  children: ReactNode
}) {
  return (
    <a
      href={href}
      tabIndex={tabIndex}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        'rounded-sm underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring',
        className,
      )}
    >
      {children}
      <ExternalLinkIcon
        aria-hidden
        className="ml-1 inline size-3 align-baseline text-muted-foreground"
      />
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  )
}

/** Says that a story is made up. */
export const SampleLabel = () => (
  <span className="rounded-full border border-input px-1.5 text-2xs text-muted-foreground">
    Sample
  </span>
)

/** A headline with where and when it was published. */
export function StoryRow({
  story: { title, url, source, publishedAt, isSample },
  market,
  about,
  aside,
}: {
  story: NewsStory
  market: Market
  /** After the time: links to what it is about, if that isn't clear from the page */
  about?: ReactNode
  /** Beside the headline, or below it on phones */
  aside?: ReactNode
}) {
  return (
    <li className={rowLayout}>
      <div className="grid min-w-0 flex-1 gap-0.5">
        <h3 className="text-sm font-medium">
          <NewTabLink href={url}>{title}</NewTabLink>
        </h3>
        <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
          {isSample && <SampleLabel />}
          <span>{source}</span>
          <time dateTime={new Date(publishedAt).toISOString()}>
            {formatStoryTime(publishedAt, market)}
          </time>
          {about}
        </p>
      </div>
      {aside}
    </li>
  )
}

export function StoryList({ stories, children }: { stories: NewsStory[]; children: ReactNode }) {
  if (stories.length === 0) {
    return <p className="p-4 text-sm text-muted-foreground">There are no recent stories.</p>
  }
  return (
    <>
      <ul className="divide-y">{children}</ul>
      {stories.some(({ isSample }) => isSample) && (
        <p className="border-t px-4 py-2.5 text-xs text-muted-foreground">
          Sample stories show how this section works. They aren&apos;t real news, and each one opens
          a lesson.
        </p>
      )}
    </>
  )
}

export function StoriesSkeleton() {
  return (
    <>
      <div className="divide-y">
        {Array.from({ length: STORIES }, (_, i) => (
          <div key={i} className={rowLayout}>
            {/* Headlines take two lines on phones */}
            <Skeleton className="h-15 sm:h-10 sm:flex-1" />
            <Skeleton className="h-4 sm:h-8 sm:w-48" />
          </div>
        ))}
      </div>
      <div className="border-t px-4 py-2.5">
        <Skeleton className="h-8 sm:h-4" />
      </div>
    </>
  )
}
