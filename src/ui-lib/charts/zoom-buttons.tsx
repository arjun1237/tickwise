import { MinusIcon, PlusIcon, RotateCcwIcon } from 'lucide-react'
import type { RefObject } from 'react'

import { Button } from '@/ui-lib/primitives/button'

/** What buttons outside a chart can do with it */
export interface ChartControls {
  zoomIn: () => void
  zoomOut: () => void
  /** Back to the latest data at the usual size */
  reset: () => void
}

const actions = [
  { action: 'zoomOut', name: 'Zoom out', icon: MinusIcon },
  { action: 'zoomIn', name: 'Zoom in', icon: PlusIcon },
  { action: 'reset', name: 'Reset zoom', icon: RotateCcwIcon },
] as const

/** Zooms a chart without a wheel, so also on phones and with the keyboard. */
export function ZoomButtons({ controls }: { controls: RefObject<ChartControls | null> }) {
  return (
    <div
      role="group"
      aria-label="Zoom the chart"
      className="flex w-fit items-center gap-0.5 rounded-lg border bg-card p-[3px]"
    >
      {actions.map(({ action, name, icon: Icon }) => (
        <Button
          key={action}
          variant="ghost"
          size="icon"
          aria-label={name}
          title={name}
          onClick={() => controls.current?.[action]()}
        >
          <Icon />
        </Button>
      ))}
    </div>
  )
}
