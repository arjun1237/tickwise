import { EllipsisIcon } from 'lucide-react'
import { useRef, useState, type ReactNode } from 'react'

import { Button } from '@/ui-lib/primitives/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/ui-lib/primitives/popover'

/** Keeps what is needed less often behind one button. For links with `menuItem`. */
export function MoreMenu({ children }: { children: ReactNode }) {
  const [isOpen, setOpen] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  return (
    <Popover open={isOpen} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button ref={trigger} variant="outline" size="icon-lg" aria-label="More" title="More">
          <EllipsisIcon />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        aria-label="More"
        collisionPadding={8}
        className="w-48 gap-0.5 p-1"
        onOpenAutoFocus={(event) => {
          // Radix skips links
          event.preventDefault()
          ;(event.currentTarget as HTMLElement).querySelector<HTMLElement>('a')?.focus()
        }}
        onClick={(event) => {
          if (!(event.target as Element).closest('a')) return
          // Now and not once it has closed, so that a modal gives the focus back to this button
          trigger.current?.focus()
          setOpen(false)
        }}
        onCloseAutoFocus={(event) => {
          // The modal has the focus by then
          if (document.activeElement?.closest('[role=dialog]')) event.preventDefault()
        }}
      >
        {children}
      </PopoverContent>
    </Popover>
  )
}
