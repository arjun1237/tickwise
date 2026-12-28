import { cn } from 'cn'
import { useId, type ReactNode } from 'react'

const tints = { up: 'bg-up/10', down: 'bg-down/10' }

/** A titled card that holds one section of a page. */
export function Panel({
  title,
  note,
  help,
  tint,
  className,
  children,
}: {
  title: string
  /** Short explanation beside the title */
  note?: string
  /** A help button for the title */
  help?: ReactNode
  /** A faint colour behind the title. The title has to say the same in words. */
  tint?: keyof typeof tints
  className?: string
  children: ReactNode
}) {
  const id = useId()
  return (
    <section
      aria-labelledby={id}
      className={cn('flex flex-col rounded-xl border bg-card', className)}
    >
      <header
        className={cn(
          'flex flex-wrap items-baseline justify-between gap-x-4 rounded-t-[inherit] border-b px-4 py-2.5',
          tint && tints[tint],
        )}
      >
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
