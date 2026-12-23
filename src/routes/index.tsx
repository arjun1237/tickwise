import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/')({
  component: Home,
})

function Home() {
  return (
    <main className="grid min-h-dvh place-content-center gap-4 text-center">
      <h1 className="text-3xl font-semibold">Tickwise</h1>
      <p>Market analysis for Indian and US stocks.</p>
    </main>
  )
}
