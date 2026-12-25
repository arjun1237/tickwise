import type * as React from 'react'
import { cn } from 'cn'
import { HoverCard as HoverCardPrimitive } from 'radix-ui'

function HoverCard({ ...props }: React.ComponentProps<typeof HoverCardPrimitive.Root>) {
  return <HoverCardPrimitive.Root data-slot="hover-card" {...props} />
}

function HoverCardTrigger({ ...props }: React.ComponentProps<typeof HoverCardPrimitive.Trigger>) {
  return <HoverCardPrimitive.Trigger data-slot="hover-card-trigger" {...props} />
}

/** Dark in both themes, so that it stands out from the page. The `dark` class sets its colours. */
function HoverCardContent({
  className,
  sideOffset = 8,
  collisionPadding = 8,
  ...props
}: React.ComponentProps<typeof HoverCardPrimitive.Content>) {
  return (
    <HoverCardPrimitive.Portal>
      <HoverCardPrimitive.Content
        data-slot="hover-card-content"
        sideOffset={sideOffset}
        collisionPadding={collisionPadding}
        className={cn(
          'dark z-50 w-72 rounded-lg border border-foreground/20 bg-raised p-3 text-sm text-foreground shadow-xl outline-hidden',
          className,
        )}
        {...props}
      />
    </HoverCardPrimitive.Portal>
  )
}

export { HoverCard, HoverCardContent, HoverCardTrigger }
