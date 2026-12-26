import { cn } from 'cn'

/**
 * Where the members of a group stand on one figure, from lowest to highest. Tall marks stand
 * out and short ones don't, so it also works without colour. Say the same in text beside it.
 */
export function MarkStrip({ marks }: { marks: { id: string; value: number; isTall: boolean }[] }) {
  const values = marks.map(({ value }) => value)
  const lowest = Math.min(...values)
  const width = Math.max(...values) - lowest || 1
  return (
    <div aria-hidden className="relative mx-0.5 h-4">
      <span className="absolute inset-x-0 top-1/2 h-px bg-border" />
      {marks.map(({ id, value, isTall }) => (
        <span
          key={id}
          className={cn(
            'absolute top-1/2 w-0.5 -translate-x-1/2 -translate-y-1/2 rounded-full',
            isTall ? 'h-4 bg-primary' : 'h-1.5 bg-muted-foreground',
          )}
          style={{ left: `${((value - lowest) / width) * 100}%` }}
        />
      ))}
    </div>
  )
}
