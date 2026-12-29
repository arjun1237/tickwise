import { CheckIcon, Share2Icon } from 'lucide-react'
import { useEffect, useState } from 'react'

import { Button } from '@/ui-lib/primitives/button'
import { Popover, PopoverAnchor, PopoverContent } from '@/ui-lib/primitives/popover'

const texts = { copied: 'Link copied', failed: "Couldn't copy" }

/** Phones and tablets have a share menu that people know. On a computer, a copied link is quicker. */
const hasShareMenu = () => 'share' in navigator && window.matchMedia('(pointer: coarse)').matches

const isCancelled = (error: unknown) => error instanceof DOMException && error.name === 'AbortError'

/** Shares the address of the page: opens the share menu on phones, and copies the link elsewhere. */
export function ShareButton({
  title,
  path,
  isSmall = false,
}: {
  /** What is shared, for the share menu */
  title: string
  /** Such as `/learn#risk`. Left out for the page as it is. */
  path?: string
  /** Only the icon, for beside a heading */
  isSmall?: boolean
}) {
  const [state, setState] = useState<'ready' | keyof typeof texts>('ready')

  useEffect(() => {
    if (state === 'ready') return
    const timer = setTimeout(() => setState('ready'), 3000)
    return () => clearTimeout(timer)
  }, [state])

  const share = async () => {
    const url = new URL(path ?? window.location.href, window.location.origin).href
    if (hasShareMenu()) {
      try {
        return await navigator.share({ title, url })
      } catch (error) {
        if (isCancelled(error)) return
        // Blocked, such as inside another app: copy the link instead
      }
    }
    try {
      await navigator.clipboard.writeText(url)
      setState('copied')
    } catch {
      setState('failed')
    }
  }

  // In a bubble, because a button that grows can push others to a new line
  return (
    <Popover open={state !== 'ready'} onOpenChange={() => setState('ready')}>
      <PopoverAnchor asChild>
        <Button
          variant={isSmall ? 'ghost' : 'outline'}
          size={isSmall ? 'icon' : 'lg'}
          aria-label={isSmall ? `Share: ${title}` : undefined}
          title={isSmall ? 'Share' : undefined}
          onClick={() => void share()}
        >
          {state === 'copied' ? <CheckIcon /> : <Share2Icon />}
          {!isSmall && 'Share'}
        </Button>
      </PopoverAnchor>
      {/* Screen readers get the status below, and the focus stays on the button */}
      <PopoverContent
        aria-hidden
        // Below a name is the price
        side={isSmall ? 'top' : 'bottom'}
        collisionPadding={8}
        className="w-auto px-3 py-1.5"
        onOpenAutoFocus={(event) => event.preventDefault()}
        onCloseAutoFocus={(event) => event.preventDefault()}
      >
        {state !== 'ready' && texts[state]}
      </PopoverContent>
      <span role="status" className="sr-only">
        {state !== 'ready' && texts[state]}
      </span>
    </Popover>
  )
}
