import type { ReactNode } from 'react'

import { useInstrument, useNames } from '@/data/queries/instruments'
import { useTheses } from '@/data/storage/theses'
import { explain } from '@/lib/glossary'
import { FormDialog, type CloseModal } from '@/ui-lib/common/form-dialog'
import { HelpTip } from '@/ui-lib/common/help-tip'
import { SectionBoundary } from '@/ui-lib/common/section-boundary'

import { ThesisForm, ThesisFormSkeleton } from './thesis-form'

interface ThesisDialogProps {
  symbol: string
  /** The price and other facts, above the form */
  info: ReactNode
  onClose: CloseModal
}

/** A modal to write a thesis on a stock or an ETF, or to change the one there is. */
export function ThesisDialog({ symbol, info, onClose }: ThesisDialogProps) {
  const name = useNames([symbol])(symbol)
  return (
    <FormDialog
      title={`Your thesis on ${name}`}
      help={<HelpTip terms={explain('thesis', 'condition', 'brokenCondition')} />}
      onClose={onClose}
      className="max-w-2xl"
    >
      <SectionBoundary
        errorTitle="Couldn't open the form"
        skeleton={<ThesisFormSkeleton />}
        resetKey={symbol}
      >
        <Editor key={symbol} {...{ symbol, info, onClose }} />
      </SectionBoundary>
    </FormDialog>
  )
}

function Editor({ symbol, info, onClose }: ThesisDialogProps) {
  const instrument = useInstrument(symbol)
  // Not a suspense query: this one reads the browser's own storage
  const theses = useTheses()
  if (!instrument) return <p className="p-4">Tickwise doesn&apos;t cover {symbol}.</p>
  if (instrument.type === 'index') {
    return (
      <p className="p-4">
        Nobody can buy an index directly, so there is no thesis on one. Write it on an ETF that
        follows {instrument.name} instead.
      </p>
    )
  }
  if (instrument.type === 'trust') {
    return <p className="p-4">Tickwise has no theses on REITs and InvITs yet.</p>
  }
  if (!theses) return <ThesisFormSkeleton />
  return (
    <ThesisForm
      instrument={instrument}
      info={info}
      thesis={theses.find((thesis) => thesis.symbol === symbol)}
      onClose={onClose}
    />
  )
}
