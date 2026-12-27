import { cn } from '@/ui-lib/utils'

/** Full while a market is open and empty while it is closed. Needs the word beside it. */
export const OpenDot = ({ isOpen }: { isOpen: boolean }) => (
  <span
    aria-hidden
    className={cn(
      'size-[7px] shrink-0 rounded-full',
      isOpen ? 'bg-up' : 'border border-muted-foreground',
    )}
  />
)
