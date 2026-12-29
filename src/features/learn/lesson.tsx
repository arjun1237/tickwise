import type { ReactNode } from 'react'

import type { LessonAnchor } from '@/lib/glossary'
import { ShareButton } from '@/ui-lib/common/share-button'

import { lessons } from './contents'
import { BackToContents } from './contents-list'

/** One lesson of the Learn page. */
export function Lesson({
  id,
  remember,
  children,
}: {
  id: LessonAnchor
  /** The one thing to take away */
  remember: string
  children: ReactNode
}) {
  const index = lessons.findIndex((lesson) => lesson.id === id)
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="grid scroll-mt-12 gap-4 border-t pt-8 [&_figure_ul]:flex [&_figure_ul]:list-none [&_figure_ul]:pl-0 [&_ul]:grid [&_ul]:list-disc [&_ul]:gap-1.5 [&_ul]:pl-5"
    >
      <div className="flex items-start justify-between gap-3">
        <h2 id={`${id}-title`} className="text-xl font-bold tracking-tight text-foreground">
          {index + 1}. {lessons[index]?.title}
        </h2>
        <ShareButton
          look="icon"
          title={`${lessons[index]?.title} · Tickwise`}
          path={`/learn#${id}`}
        />
      </div>
      {children}
      <p className="rounded-lg border bg-inset px-4 py-3">
        <strong className="font-semibold text-primary">Remember:</strong> {remember}
      </p>
      <BackToContents />
    </section>
  )
}

const topics = lessons.flatMap((lesson) => lesson.topics)

/** The heading of a topic, with the title from the list of contents. */
export const Topic = ({ id }: { id: LessonAnchor }) => (
  <h3 id={id} className="mt-2 scroll-mt-12 font-semibold text-foreground">
    {topics.find((topic) => topic.id === id)?.title}
  </h3>
)
