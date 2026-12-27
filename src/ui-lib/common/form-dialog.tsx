import { useBlocker } from '@tanstack/react-router'
import { XIcon } from 'lucide-react'
import { useId, useRef, useState, type ReactNode } from 'react'

import { Button } from '@/ui-lib/primitives/button'
import { Dialog, DialogClose, DialogContent, DialogTitle } from '@/ui-lib/primitives/dialog'

import { keepScrollKeys } from './scroll-keys'

/** Closes the modal. A form with changes asks first, unless the caller is sure. */
export type CloseModal = (isSure?: boolean) => void

/**
 * A modal for a form, open for as long as it is rendered. Its address belongs to the route, see
 * `useCloseModal`. Put a `DialogForm` inside.
 */
export function FormDialog({
  title,
  help,
  onClose,
  className,
  children,
}: {
  title: string
  /** A help button for the title */
  help?: ReactNode
  onClose: CloseModal
  className?: string
  children: ReactNode
}) {
  const opener = useRef<Element | null>(null)
  return (
    <Dialog open onOpenChange={() => onClose()}>
      <DialogContent
        aria-describedby={undefined}
        className={className}
        onKeyDown={(event) =>
          keepScrollKeys(event, event.currentTarget.querySelector<HTMLElement>('.overflow-y-auto'))
        }
        onOpenAutoFocus={(event) => {
          event.preventDefault()
          opener.current = document.activeElement
          // Not a field: on phones, the keyboard would cover half of the form
          ;(event.currentTarget as HTMLElement).focus()
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault()
          const { current } = opener
          const isThere = current?.isConnected && current !== document.body
          const target = isThere ? current : document.querySelector('main')
          if (target instanceof HTMLElement) target.focus({ preventScroll: true })
        }}
      >
        <header className="flex items-center gap-1.5 border-b py-2.5 pr-2.5 pl-4">
          <DialogTitle className="min-w-0 break-words">{title}</DialogTitle>
          {help}
          <DialogClose asChild>
            <Button variant="ghost" size="icon" aria-label="Close" className="ml-auto">
              <XIcon />
            </Button>
          </DialogClose>
        </header>
        {children}
      </DialogContent>
    </Dialog>
  )
}

/** A form that scrolls between the title and its buttons, so both are always in reach. */
export function DialogForm({
  hasChanges,
  onSubmit,
  onClose,
  actions,
  children,
}: {
  /** Whether closing would lose something the user entered */
  hasChanges: boolean
  onSubmit: () => void
  onClose: CloseModal
  /** The button to save, and what went wrong with it */
  actions: ReactNode
  children: ReactNode
}) {
  const id = useId()
  const [isAsking, setAsking] = useState(false)
  // Every way out changes the address: Back, Escape, a click beside the modal, a link inside it
  useBlocker({
    disabled: !hasChanges,
    shouldBlockFn: () => {
      setAsking(true)
      return true
    },
  })
  return (
    <form
      className="flex min-h-0 flex-col"
      onSubmit={(event) => {
        event.preventDefault()
        onSubmit()
      }}
    >
      <div className="min-h-0 overflow-y-auto overscroll-contain p-4">{children}</div>
      <footer className="flex flex-wrap items-center gap-2 border-t px-4 py-3">
        {isAsking && hasChanges ? (
          <div
            role="group"
            aria-labelledby={id}
            className="flex flex-wrap items-center gap-x-3 gap-y-2"
          >
            <p id={id} className="font-medium">
              Close without saving?
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="lg"
                variant="outline"
                autoFocus
                onClick={() => setAsking(false)}
              >
                Keep editing
              </Button>
              <Button type="button" size="lg" variant="destructive" onClick={() => onClose(true)}>
                Discard
              </Button>
            </div>
          </div>
        ) : (
          <>
            {actions}
            <Button type="button" size="lg" variant="ghost" onClick={() => onClose()}>
              Cancel
            </Button>
          </>
        )}
      </footer>
    </form>
  )
}
