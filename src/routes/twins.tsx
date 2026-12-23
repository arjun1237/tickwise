import { createFileRoute } from '@tanstack/react-router'

import { pageTitle } from '@/app/page-title'
import { PlannedPage } from '@/app/planned-page'

export const Route = createFileRoute('/twins')({
  head: pageTitle('Cross-Border Twins'),
  component: Twins,
})

function Twins() {
  return (
    <PlannedPage title="Cross-Border Twins">
      Matched Indian and US companies, with returns adjusted for currency.
    </PlannedPage>
  )
}
