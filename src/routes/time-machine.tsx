import { createFileRoute } from '@tanstack/react-router'

import { pageTitle } from '@/app/page-title'
import { PlannedPage } from '@/app/planned-page'

export const Route = createFileRoute('/time-machine')({
  head: pageTitle('Time Machine'),
  component: TimeMachine,
})

function TimeMachine() {
  return (
    <PlannedPage title="Time Machine">
      Practise on past charts with the future hidden, then see how your call turned out.
    </PlannedPage>
  )
}
