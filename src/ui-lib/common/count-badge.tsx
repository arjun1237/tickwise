/** A small number beside a menu item. Nothing for zero. */
export function CountBadge({ count, meaning }: { count: number; meaning: string }) {
  if (count === 0) return null
  return (
    <span className="relative ml-1.5 inline-grid h-5 min-w-5 place-content-center rounded-full bg-primary px-1 text-xs font-semibold text-primary-foreground">
      <span aria-hidden>{count}</span>
      <span className="sr-only">, {meaning}</span>
    </span>
  )
}
