import { useState } from 'react'

import { useAlerts, useAlertsIfAny } from '@/data/storage/alerts'
import type { Alert } from '@/lib/alerts/alerts'
import { explain } from '@/lib/glossary'
import { FormDialog, type CloseModal } from '@/ui-lib/common/form-dialog'
import { HelpTip } from '@/ui-lib/common/help-tip'
import { SectionBoundary } from '@/ui-lib/common/section-boundary'

import { AlertForm, AlertFormSkeleton } from './alert-form'
import { AlertRow } from './alert-row'
import { Undo } from './undo'
import { useNames } from './use-names'

interface AlertDialogProps {
  symbol: string
  /** Its id. Without one, the modal is for a new alert. */
  editing?: string
  /** Turns the modal into the one for this alert, from the list of those that wait */
  onEdit: (id: string) => void
  onClose: CloseModal
}

/** A modal to set an alert for a stock, with those that already wait, or to edit one of them. */
export function AlertDialog({ symbol, editing, onEdit, onClose }: AlertDialogProps) {
  const name = useNames([symbol])(symbol)
  return (
    <FormDialog
      title={`${editing ? 'Edit' : 'New'} alert for ${name}`}
      help={<HelpTip terms={explain('alert')} />}
      onClose={onClose}
    >
      <SectionBoundary
        errorTitle="Couldn't load the price"
        skeleton={<AlertFormSkeleton />}
        resetKey={editing ?? symbol}
      >
        {editing ? (
          <SavedAlertForm key={editing} id={editing} symbol={symbol} onClose={onClose} />
        ) : (
          <AlertForm key={symbol} symbol={symbol} onClose={onClose}>
            <Waiting symbol={symbol} name={name} onEdit={onEdit} />
          </AlertForm>
        )}
      </SectionBoundary>
    </FormDialog>
  )
}

function SavedAlertForm({
  id,
  symbol,
  onClose,
}: {
  id: string
  symbol: string
  onClose: CloseModal
}) {
  // Not a suspense query: this one reads the browser's own storage
  const alerts = useAlerts()
  const found = alerts?.find((alert) => alert.id === id && alert.symbol === symbol)
  // With a new level it is saved under another id, a moment before the modal closes
  const [known, setKnown] = useState(found)
  if (found && !known) setKnown(found)
  const alert = found ?? known
  if (!alerts) return <AlertFormSkeleton />
  if (!alert) {
    return (
      <p className="p-4">
        This alert isn&apos;t in this browser. It may have been changed or deleted.
      </p>
    )
  }
  return <AlertForm symbol={symbol} alert={alert} onClose={onClose} />
}

/** So that nobody sets the same alert twice. Nothing without any. */
function Waiting({
  symbol,
  name,
  onEdit,
}: {
  symbol: string
  name: string
  onEdit: (id: string) => void
}) {
  const alerts = useAlertsIfAny()
  const [deleted, setDeleted] = useState<Alert | null>(null)
  const waiting = alerts.filter((alert) => alert.symbol === symbol && !alert.reached)
  return (
    <div className="grid w-full gap-3 empty:hidden">
      {deleted && !alerts.some(({ id }) => id === deleted.id) && (
        <Undo key={deleted.id} alert={deleted} name={name} onClose={() => setDeleted(null)} />
      )}
      {waiting.length > 0 && (
        <div className="rounded-lg border">
          <p className="px-4 pt-2.5 text-xs text-muted-foreground">Already waiting</p>
          <ul aria-label="Already waiting" className="divide-y">
            {waiting.map((alert) => (
              <AlertRow key={alert.id} alert={alert} onEdit={onEdit} onDeleted={setDeleted} />
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
