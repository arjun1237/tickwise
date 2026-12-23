import { createFileRoute } from '@tanstack/react-router'

import { PaletteSwitch, ThemeToggle } from '@/features/preferences'
import { Button } from '@/ui-lib/primitives/button'

export const Route = createFileRoute('/')({
  component: Home,
})

// Temporary: shows the design tokens until the market overview replaces it (Phase 1, step 7)
function Home() {
  return (
    <main className="mx-auto grid min-h-dvh max-w-md content-center gap-6 p-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold tracking-tight">Tickwise</h1>
        <div className="flex items-center gap-2">
          <PaletteSwitch />
          <ThemeToggle />
        </div>
      </header>

      <section className="grid gap-4 rounded-xl border bg-card p-5">
        <div>
          <h2 className="font-semibold">Sample Industries</h2>
          <p className="text-xs text-muted-foreground">Made-up company and prices</p>
        </div>
        <p className="font-mono text-2xl font-semibold">₹2,948.35</p>
        <dl className="grid grid-cols-2 gap-3 font-mono text-sm">
          <div className="rounded-lg border bg-inset p-3">
            <dt className="font-sans text-xs text-muted-foreground">Today</dt>
            <dd className="text-up">▲ +36.20 (+1.24%)</dd>
          </div>
          <div className="rounded-lg border bg-inset p-3">
            <dt className="font-sans text-xs text-muted-foreground">This month</dt>
            <dd className="text-down">▼ −58.10 (−1.93%)</dd>
          </div>
        </dl>
        <div className="flex gap-2">
          <Button size="lg">+ Watchlist</Button>
          <Button size="lg" variant="outline">
            Compare
          </Button>
        </div>
      </section>
    </main>
  )
}
