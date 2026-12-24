import { cn } from 'cn'
import { useId, type ReactNode } from 'react'

/** A titled card that holds one section of a page. */
export function Panel({
  title,
  note,
  help,
  className,
  children,
}: {
  title: string
  /** Short explanation beside the title */
  note?: string
  /** A help button for the title */
  help?: ReactNode
  className?: string
  children: ReactNode
}) {
  const id = useId()
  return (
    <section
      aria-labelledby={id}
      className={cn('flex flex-col rounded-xl border bg-card', className)}
    >
      <header className="flex flex-wrap items-baseline justify-between gap-x-4 border-b px-4 py-2.5">
        <div className="flex items-center gap-1.5">
          <h2 id={id} className="font-semibold">
            {title}
          </h2>
          {help}
        </div>
        {note && <p className="text-xs text-muted-foreground">{note}</p>}
      </header>
      {children}
    </section>
  )
}
