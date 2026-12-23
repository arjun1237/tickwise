import { createRootRoute, Link, Outlet } from '@tanstack/react-router'

export const Route = createRootRoute({
  component: Root,
  notFoundComponent: NotFound,
})

function Root() {
  return (
    <>
      {/* The companies are real, so say on every page that the prices are not */}
      {import.meta.env.VITE_DATA_SOURCE === 'simulated' && (
        <p
          role="note"
          className="sticky top-0 z-50 border-b bg-header px-4 py-1.5 text-center text-xs text-warning"
        >
          <strong className="font-semibold">Simulated data.</strong> Company names are real, prices
          are not.
        </p>
      )}
      <Outlet />
    </>
  )
}

function NotFound() {
  return (
    <main className="grid min-h-dvh place-content-center gap-2 text-center">
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <Link to="/" className="underline underline-offset-4">
        Back to Tickwise
      </Link>
    </main>
  )
}
