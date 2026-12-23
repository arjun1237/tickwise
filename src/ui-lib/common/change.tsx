import { cn } from 'cn'

import { direction, formatPercent } from '@/lib/format/numbers'

const colour = { up: 'text-up', down: 'text-down', flat: 'text-muted-foreground' }

/** A move as a coloured, signed percentage, such as +1.24%. */
export function Change({ ratio, className }: { ratio: number; className?: string }) {
  return (
    <span className={cn('font-mono', colour[direction(ratio)], className)}>
      {formatPercent(ratio)}
    </span>
  )
}
