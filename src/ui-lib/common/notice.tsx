import { XIcon, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

import { Button } from '@/ui-lib/primitives/button'

/** A small card in the corner of any page. Put it inside an element with the role `status`. */
export function Notice({
  icon: Icon,
  onClose,
  children,
}: {
  icon: LucideIcon
  onClose: () => void
  children: ReactNode
}) {
  return (
    <div className="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border bg-popover p-4 text-sm shadow-lg sm:w-96">
      <Icon aria-hidden className="mt-0.5 size-4 shrink-0 text-warning" />
      <div className="grid min-w-0 flex-1 justify-items-start gap-1.5">{children}</div>
      <Button variant="ghost" size="icon-sm" aria-label="Close" onClick={onClose}>
        <XIcon />
      </Button>
    </div>
  )
}
