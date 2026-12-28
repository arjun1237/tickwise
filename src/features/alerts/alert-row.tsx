import { PencilIcon, Trash2Icon } from 'lucide-react'
import { useState, type ReactNode } from 'react'

import { deleteAlert } from '@/data/storage/alerts'
import type { Alert } from '@/lib/alerts/alerts'
import { describeAlert } from '@/lib/alerts/words'
import { Button } from '@/ui-lib/primitives/button'

/** One alert, with buttons to edit and delete it. */
export function AlertRow({
  alert,
  name,
  children,
  onEdit,
  onDeleted,
}: {
  alert: Alert
  /** What it is for, where it isn't clear from the place */
  name?: ReactNode
  /** What there is to say about it now */
  children?: ReactNode
  onEdit: (id: string) => void
  onDeleted?: (alert: Alert) => void
}) {
  const [hasFailed, setFailed] = useState(false)
  const text = describeAlert(alert)
  return (
    <li className="flex items-start gap-3 px-4 py-2.5 text-sm">
      <div className="grid min-w-0 flex-1 gap-0.5">
        {name}
        <p className="font-medium">{text}</p>
        {children}
        {alert.note && (
          <p className="text-xs break-words text-secondary-foreground">Your note: {alert.note}</p>
        )}
        {hasFailed && (
          <p role="alert" className="text-xs text-destructive">
            Couldn&apos;t delete it. Try again.
          </p>
        )}
      </div>
      <div className="flex">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={`Edit the alert “${text}” for ${alert.symbol}`}
          title="Edit"
          onClick={() => onEdit(alert.id)}
        >
          <PencilIcon />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          title="Delete"
          aria-label={`Delete the alert “${text}” for ${alert.symbol}`}
          onClick={() =>
            void deleteAlert(alert.id).then(
              () => onDeleted?.(alert),
              () => setFailed(true),
            )
          }
        >
          <Trash2Icon />
        </Button>
      </div>
    </li>
  )
}
