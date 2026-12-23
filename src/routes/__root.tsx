import { createRootRoute, HeadContent, Link, Outlet } from '@tanstack/react-router'

import { AppShell } from '@/app/app-shell'

export const Route = createRootRoute({
  head: () => ({ meta: [{ title: 'Tickwise' }] }),
  component: Root,
  notFoundComponent: NotFound,
})

function Root() {
  return (
    <>
      <HeadContent />
      <AppShell>
        <Outlet />
      </AppShell>
    </>
  )
}

function NotFound() {
  return (
    <div className="grid justify-items-center gap-2 py-24 text-center">
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <Link to="/" className="underline underline-offset-4">
        Back to the markets
      </Link>
    </div>
  )
}
