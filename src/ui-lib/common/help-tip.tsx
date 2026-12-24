import { Link } from '@tanstack/react-router'
import { CircleHelpIcon } from 'lucide-react'
import { cn } from 'cn'

import type { Term } from '@/lib/glossary'
import { Popover, PopoverContent, PopoverTrigger } from '@/ui-lib/primitives/popover'

/**
 * A small "?" that explains the terms beside it. It opens on a click and not on hover, so it
 * also works on phones and with the keyboard. Place it beside a heading, not inside it.
 */
export function HelpTip({ terms, className }: { terms: Term[]; className?: string }) {
  const names = terms.map(({ name }) => name).join(', ')
  return (
    <Popover>
      <PopoverTrigger
        aria-label={`Explain ${names}`}
        className={cn(
          // The invisible edge makes it easier to tap
          'relative inline-grid size-4 shrink-0 place-content-center rounded-full text-muted-foreground outline-none after:absolute after:-inset-1.5 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring aria-expanded:text-primary',
          className,
        )}
      >
        <CircleHelpIcon aria-hidden className="size-3.5" />
      </PopoverTrigger>
      <PopoverContent
        aria-label={`About ${names}`}
        collisionPadding={8}
        className="max-h-(--radix-popover-content-available-height) max-w-[calc(100vw-1rem)] gap-3 overflow-y-auto p-3.5"
      >
        {terms.map(({ id, name, full, meaning, lesson }) => (
          <div key={id} className="grid gap-1">
            <p className="font-semibold">
              {name}
              {full && (
                <span className="block text-xs font-normal text-muted-foreground">{full}</span>
              )}
            </p>
            <p className="text-secondary-foreground">{meaning}</p>
            <Link
              to={lesson ? '/learn' : '/glossary'}
              hash={lesson ?? id}
              className="justify-self-start rounded-sm text-xs text-primary underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {lesson ? 'Learn more, with pictures' : 'See it in the glossary'}
            </Link>
          </div>
        ))}
      </PopoverContent>
    </Popover>
  )
}
