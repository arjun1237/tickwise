import type { ReactNode } from 'react'

import type { LessonAnchor } from '@/lib/glossary'

/** One lesson of the Learn page. */
export function Lesson({
  id,
  title,
  remember,
  children,
}: {
  id: LessonAnchor
  title: string
  /** The one thing to take away */
  remember: string
  children: ReactNode
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="grid scroll-mt-12 gap-4 border-t pt-8 [&_figure_ul]:flex [&_figure_ul]:list-none [&_figure_ul]:pl-0 [&_ul]:grid [&_ul]:list-disc [&_ul]:gap-1.5 [&_ul]:pl-5"
    >
      <h2 id={`${id}-title`} className="text-xl font-bold tracking-tight text-foreground">
        {title}
      </h2>
      {children}
      <p className="rounded-lg border bg-inset px-4 py-3">
        <strong className="font-semibold text-primary">Remember:</strong> {remember}
      </p>
    </section>
  )
}

export const Topic = ({ id, children }: { id?: LessonAnchor; children: string }) => (
  <h3 id={id} className="mt-2 scroll-mt-12 font-semibold text-foreground">
    {children}
  </h3>
)
