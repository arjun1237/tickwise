import { createFileRoute } from '@tanstack/react-router'

import { pageTitle } from '@/app/page-title'
import { PlannedPage } from '@/app/planned-page'

export const Route = createFileRoute('/theses')({
  head: pageTitle('Thesis Tracker'),
  component: Theses,
})

function Theses() {
  return (
    <PlannedPage title="Thesis Tracker">
      Write down why you bought a stock, and get alerted when that reason no longer holds.
    </PlannedPage>
  )
}
