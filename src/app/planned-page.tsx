/** Stands in for a page that a later roadmap step builds. */
export function PlannedPage({ title, children }: { title: string; children: string }) {
  return (
    <div className="grid justify-items-start gap-3">
      <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
      <p className="max-w-prose text-secondary-foreground">{children}</p>
      <p className="rounded-full border px-3 py-1 text-xs text-muted-foreground">Not built yet</p>
    </div>
  )
}
