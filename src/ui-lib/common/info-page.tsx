import type { ReactNode } from 'react'

import { cn } from '@/ui-lib/utils'

/** A page of text, such as About or the glossary. */
export function InfoPage({
  title,
  intro,
  wide = false,
  children,
}: {
  title: string
  intro: string
  /** Uses more of a wide screen. Only for pages that fill it with more than long lines. */
  wide?: boolean
  children: ReactNode
}) {
  return (
    <article
      className={cn(
        'mx-auto grid max-w-3xl grid-cols-1 gap-8 leading-relaxed text-secondary-foreground [&_a]:rounded-sm [&_a]:text-primary [&_a]:underline [&_a]:underline-offset-4 [&_a]:outline-none [&_a:focus-visible]:ring-2 [&_a:focus-visible]:ring-ring',
        wide && 'xl:max-w-[75rem]',
      )}
    >
      <header className="grid gap-2">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">{title}</h1>
        <p className="text-lg leading-relaxed">{intro}</p>
      </header>
      {children}
    </article>
  )
}

export function InfoSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="grid gap-3 [&_ul]:grid [&_ul]:list-disc [&_ul]:gap-1.5 [&_ul]:pl-5">
      <h2 className="text-lg font-semibold text-foreground">{title}</h2>
      {children}
    </section>
  )
}

interface Definition {
  /** Makes it possible to link to this entry */
  id?: string
  name: string
  /** What an abbreviation stands for */
  full?: string
  meaning: string
}

/** Names with an explanation each. */
export function Definitions({
  items,
  twoColumns = false,
}: {
  items: Definition[]
  /** On wide screens. Needs a `wide` page. */
  twoColumns?: boolean
}) {
  return (
    <div className="overflow-clip rounded-xl border bg-card">
      {/* Every entry has a line below it. The last one falls outside the box. */}
      <dl
        className={cn(
          '-mb-px',
          twoColumns && 'xl:columns-2 xl:gap-0 xl:[column-rule:1px_solid_var(--border)]',
        )}
      >
        {items.map(({ id, name, full, meaning }) => (
          <div
            key={name}
            id={id}
            className="grid scroll-mt-12 break-inside-avoid gap-x-6 gap-y-1 border-b px-4 py-3 target:bg-accent sm:grid-cols-[11rem_1fr]"
          >
            <dt className="font-semibold text-foreground">
              {name}
              {full && (
                <span className="block text-xs font-normal text-muted-foreground">{full}</span>
              )}
            </dt>
            <dd>{meaning}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
