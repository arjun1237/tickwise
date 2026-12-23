import { createFileRoute } from '@tanstack/react-router'

import { pageTitle } from '@/app/page-title'
import { PlannedPage } from '@/app/planned-page'

export const Route = createFileRoute('/screener')({
  head: pageTitle('Screener'),
  component: Screener,
})

function Screener() {
  return (
    <PlannedPage title="Screener">
      Filter stocks by fundamentals and technical indicators, and save your screens.
    </PlannedPage>
  )
}
