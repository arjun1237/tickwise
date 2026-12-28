import { LoaderCircleIcon } from 'lucide-react'
import type { ReactNode } from 'react'

import { cn } from '@/ui-lib/utils'

/** A whole page that still shows its old content while the next one loads, and says so. */
export function ChangingPage({
  isChanging,
  label,
  children,
}: {
  isChanging: boolean
  /** What is loading, such as "Loading United States…" */
  label: string
  children: ReactNode
}) {
  // Both wait a moment, so nothing flickers when the next content is already there
  const delayed = isChanging && 'transition-opacity delay-150'
  return (
    <div>
      {/* Without a height of its own, and in sight wherever the page is scrolled to */}
      <div role="status" className="pointer-events-none sticky top-10 z-30 flex h-0 justify-center">
        <p
          className={cn(
            'flex h-9 items-center gap-2 rounded-full border bg-popover px-4 text-sm font-semibold whitespace-nowrap text-popover-foreground shadow-lg',
            isChanging ? 'opacity-100' : 'opacity-0',
            delayed,
          )}
        >
          {isChanging && (
            <>
              <LoaderCircleIcon aria-hidden className="size-4 animate-spin text-primary" />
              {label}
            </>
          )}
        </p>
      </div>
      <div
        aria-busy={isChanging}
        className={cn('grid grid-cols-1 gap-4', isChanging && 'opacity-50', delayed)}
      >
        {children}
      </div>
    </div>
  )
}
