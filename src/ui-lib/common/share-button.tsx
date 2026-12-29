import { CheckIcon, Share2Icon } from 'lucide-react'
import { useEffect, useState } from 'react'

import { Button } from '@/ui-lib/primitives/button'

const texts = { ready: 'Share', copied: 'Link copied', failed: "Couldn't copy" }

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
  const [state, setState] = useState<keyof typeof texts>('ready')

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

  const showsText = !isSmall || state !== 'ready'
  return (
    <>
      <Button
        variant={isSmall ? 'ghost' : 'outline'}
        size={!isSmall ? 'lg' : showsText ? 'default' : 'icon'}
        aria-label={isSmall ? `Share: ${title}` : undefined}
        title={isSmall ? 'Share' : undefined}
        onClick={() => void share()}
      >
        {state === 'copied' ? <CheckIcon /> : <Share2Icon />}
        {showsText && texts[state]}
      </Button>
      <span role="status" className="sr-only">
        {state !== 'ready' && texts[state]}
      </span>
    </>
  )
}
