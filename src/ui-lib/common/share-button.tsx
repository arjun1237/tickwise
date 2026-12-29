import { CheckIcon, Share2Icon } from 'lucide-react'
import { useEffect, useState } from 'react'

import { Button } from '@/ui-lib/primitives/button'
import { Popover, PopoverAnchor, PopoverContent } from '@/ui-lib/primitives/popover'

import { menuItem } from './menu-item'

const looks = {
  button: { variant: 'outline', size: 'lg' },
  icon: { variant: 'ghost', size: 'icon' },
  item: menuItem,
} as const

const texts = { copied: 'Link copied', failed: "Couldn't copy" }

/** Phones and tablets have a share menu that people know. On a computer, a copied link is quicker. */
const hasShareMenu = () => 'share' in navigator && window.matchMedia('(pointer: coarse)').matches

const isCancelled = (error: unknown) => error instanceof DOMException && error.name === 'AbortError'

/** Shares the address of the page: opens the share menu on phones, and copies the link elsewhere. */
export function ShareButton({
  title,
  path,
  look = 'button',
}: {
  /** What is shared, for the share menu */
  title: string
  /** Such as `/learn#risk`. Left out for the page as it is. */
  path?: string
  /** `icon` is for beside a heading, `item` for a `MoreMenu` */
  look?: keyof typeof looks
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
          {...looks[look]}
          aria-label={look === 'icon' ? `Share: ${title}` : undefined}
          title={look === 'icon' ? 'Share' : undefined}
          onClick={() => void share()}
        >
          {state === 'copied' ? <CheckIcon /> : <Share2Icon />}
          {look !== 'icon' && 'Share'}
        </Button>
      </PopoverAnchor>
      {/* Screen readers get the status below, and the focus stays on the button */}
      <PopoverContent
        aria-hidden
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
