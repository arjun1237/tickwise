import { createFileRoute } from '@tanstack/react-router'

import { pageTitle } from '@/app/page-title'
import { PlannedPage } from '@/app/planned-page'

export const Route = createFileRoute('/watchlist')({
  head: pageTitle('Watchlist'),
  component: Watchlist,
})

function Watchlist() {
  return (
    <PlannedPage title="Watchlist">
      The stocks you follow, with live prices, saved in this browser.
    </PlannedPage>
  )
}
