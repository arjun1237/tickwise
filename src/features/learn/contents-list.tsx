import { useLinkProps } from '@tanstack/react-router'
import { useEffect, useRef, type ReactNode } from 'react'

import { cn } from '@/ui-lib/utils'

import { lessons } from './contents'
import { useCurrentAnchor } from './use-current-anchor'

const CONTENTS = 'contents'

const prefersStill = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Scrolls to a place on the Learn page. */
function JumpLink({
  to,
  isCurrent = false,
  className,
  children,
}: {
  to: string
  isCurrent?: boolean
  className?: string
  children: ReactNode
}) {
  const scroll: ScrollIntoViewOptions = { behavior: prefersStill() ? 'instant' : 'smooth' }
  const props = useLinkProps({
    to: '/learn',
    hash: to,
    hashScrollIntoView: scroll,
    className,
    onClick: (event) => {
      // The router doesn't scroll if the address already ends in this anchor
      const isPlainClick = !(event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)
      if (!isPlainClick || window.location.hash !== `#${to}`) return
      event.preventDefault()
      document.getElementById(to)?.scrollIntoView(scroll)
    },
  })
  return (
    // The router marks every link to this page as the current one, so this comes after its props
    <a
      {...props}
      aria-current={isCurrent ? 'location' : undefined}
      data-current={isCurrent || undefined}
    >
      {children}
    </a>
  )
}

/**
 * Every lesson with its topics, each a link to its place on the page. A card above the lessons,
 * and on wide screens a column beside them that stays in view and marks what is being read.
 */
export function LessonContents() {
  const list = useRef<HTMLElement>(null)
  const current = useCurrentAnchor()

  // Keeps the current topic visible when the column is taller than the window
  useEffect(() => {
    const nav = list.current
    const link = nav?.querySelector<HTMLElement>('[data-current]')
    if (!nav || !link || nav.scrollHeight <= nav.clientHeight) return
    const offset = link.getBoundingClientRect().top - nav.getBoundingClientRect().top
    // Not scrollIntoView, which would also move the page
    nav.scrollTop += offset - nav.clientHeight / 2
  }, [current])

  const side =
    'xl:text-muted-foreground! xl:no-underline! xl:hover:text-foreground! xl:data-current:text-primary!'
  return (
    <nav
      ref={list}
      id={CONTENTS}
      aria-label="Lessons"
      className="scroll-mt-12 rounded-xl border bg-card p-4 sm:p-5 xl:sticky xl:top-12 xl:max-h-[calc(100dvh-4rem)] xl:[scrollbar-width:thin] xl:overflow-y-auto xl:rounded-none xl:border-0 xl:bg-transparent xl:p-1 xl:leading-snug"
    >
      <ol className="gap-x-10 sm:columns-2 xl:columns-auto">
        {lessons.map(({ id, title, topics }, i) => (
          <li key={id} className="mb-5 break-inside-avoid xl:mb-3">
            <JumpLink
              to={id}
              isCurrent={current === id}
              className={cn('font-semibold xl:text-sm', side)}
            >
              {i + 1}. {title}
            </JumpLink>
            <ul className="mt-1.5 grid gap-1 text-sm xl:mt-1 xl:gap-0 xl:border-l xl:text-xs">
              {topics.map((topic) => (
                <li key={topic.id}>
                  <JumpLink
                    to={topic.id}
                    isCurrent={current === topic.id}
                    className={cn(
                      'inline-block py-0.5 no-underline! hover:underline! xl:-ml-px xl:block xl:rounded-none! xl:border-l-2 xl:border-transparent xl:pl-3 xl:data-current:border-primary',
                      side,
                    )}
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

/** Not needed on wide screens, where the list stays in view. */
export const BackToContents = () => (
  <JumpLink to={CONTENTS} className="justify-self-start text-sm xl:hidden">
    Back to all lessons
  </JumpLink>
)
