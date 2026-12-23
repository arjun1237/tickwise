import { createFileRoute } from '@tanstack/react-router'

import { pageTitle } from '@/app/page-title'
import { PlannedPage } from '@/app/planned-page'

export const Route = createFileRoute('/compare')({
  head: pageTitle('Compare'),
  component: Compare,
})

function Compare() {
  return (
    <PlannedPage title="Compare">
      Up to five Indian and US stocks side by side: performance, fundamentals and valuation.
    </PlannedPage>
  )
}
