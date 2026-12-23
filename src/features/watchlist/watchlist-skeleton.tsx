import { Skeleton } from '@/ui-lib/primitives/skeleton'

export function WatchlistSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="divide-y">
      <div className="h-8" />
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex h-14 items-center justify-between px-4">
          <Skeleton className="h-9 w-40" />
          <Skeleton className="h-5 w-32" />
        </div>
      ))}
    </div>
  )
}
