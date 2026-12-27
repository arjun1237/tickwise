import { useState } from 'react'

import { saveAlert } from '@/data/storage/alerts'
import type { Alert } from '@/lib/alerts/alerts'
import { Button } from '@/ui-lib/primitives/button'

/** Offers to put a deleted alert back. */
export function Undo({
  alert,
  name,
  onClose,
}: {
  alert: Alert
  name: string
  onClose: () => void
}) {
  const [hasFailed, setFailed] = useState(false)
  return (
    <div
      role="status"
      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-card px-4 py-2 text-sm"
    >
      <p>{hasFailed ? "Couldn't put it back. Try again." : `An alert for ${name} was deleted.`}</p>
      <div className="flex gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={() => void saveAlert(alert).then(onClose, () => setFailed(true))}
        >
          Undo
        </Button>
        <Button type="button" variant="ghost" onClick={onClose}>
          Close
        </Button>
      </div>
    </div>
  )
}
