import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'

import { lessons } from './contents'

const CONTENTS = 'contents'

const prefersStill = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Scrolls to a place on the Learn page. */
function JumpLink({
  to,
  className,
  children,
}: {
  to: string
  className?: string
  children: ReactNode
}) {
  const scroll: ScrollIntoViewOptions = { behavior: prefersStill() ? 'instant' : 'smooth' }
  return (
    <Link
      to="/learn"
      hash={to}
      hashScrollIntoView={scroll}
      onClick={(event) => {
        // The router doesn't scroll if the address already ends in this anchor
        const isPlainClick = !(event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)
        if (!isPlainClick || window.location.hash !== `#${to}`) return
        event.preventDefault()
        document.getElementById(to)?.scrollIntoView(scroll)
      }}
      className={className}
    >
      {children}
    </Link>
  )
}

/** Every lesson with its topics, each a link to its place on the page. */
export function LessonContents() {
  return (
    <nav
      id={CONTENTS}
      aria-label="Lessons"
      className="scroll-mt-12 rounded-xl border bg-card p-4 sm:p-5"
    >
      <ol className="gap-x-10 sm:columns-2">
        {lessons.map(({ id, title, topics }, i) => (
          <li key={id} className="mb-5 break-inside-avoid">
            <JumpLink to={id} className="font-semibold">
              {i + 1}. {title}
            </JumpLink>
            <ul className="mt-1.5 grid gap-1 text-sm">
              {topics.map((topic) => (
                <li key={topic.id}>
                  <JumpLink
                    to={topic.id}
                    className="inline-block py-0.5 no-underline! hover:underline!"
                  >
                    {topic.title}
                  </JumpLink>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
    </nav>
  )
}

export const BackToContents = () => (
  <JumpLink to={CONTENTS} className="justify-self-start text-sm">
    Back to all lessons
  </JumpLink>
)
