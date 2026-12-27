import { useState } from 'react'

import { useAlertsIfAny } from '@/data/storage/alerts'
import type { Alert } from '@/lib/alerts/alerts'
import { explain } from '@/lib/glossary'
import { FormDialog, type CloseModal } from '@/ui-lib/common/form-dialog'
import { HelpTip } from '@/ui-lib/common/help-tip'
import { SectionBoundary } from '@/ui-lib/common/section-boundary'

import { AlertForm, AlertFormSkeleton } from './alert-form'
import { AlertRow } from './alert-row'
import { Undo } from './undo'
import { useNames } from './use-names'

/** A modal to set an alert for a stock, with those that already wait. */
export function AlertDialog({ symbol, onClose }: { symbol: string; onClose: CloseModal }) {
  const name = useNames([symbol])(symbol)
  return (
    <FormDialog
      title={`New alert for ${name}`}
      help={<HelpTip terms={explain('alert')} />}
      onClose={onClose}
    >
      <SectionBoundary
        errorTitle="Couldn't load the price"
        skeleton={<AlertFormSkeleton />}
        resetKey={symbol}
      >
        <AlertForm key={symbol} symbol={symbol} onClose={onClose}>
          <Waiting symbol={symbol} name={name} />
        </AlertForm>
      </SectionBoundary>
    </FormDialog>
  )
}

/** So that nobody sets the same alert twice. Nothing without any. */
function Waiting({ symbol, name }: { symbol: string; name: string }) {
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
              <AlertRow key={alert.id} alert={alert} onDeleted={setDeleted} />
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
