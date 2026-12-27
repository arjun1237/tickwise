import { useQuery } from '@tanstack/react-query'

import { stocksQuery } from '@/data/queries/stocks'
import { useTheses } from '@/data/storage/theses'
import { explain } from '@/lib/glossary'
import { parseSymbol } from '@/lib/market/symbols'
import { FormDialog, type CloseModal } from '@/ui-lib/common/form-dialog'
import { HelpTip } from '@/ui-lib/common/help-tip'
import { SectionBoundary } from '@/ui-lib/common/section-boundary'

import { ThesisForm, ThesisFormSkeleton } from './thesis-form'
import { useStock } from './use-stock'

interface ThesisDialogProps {
  symbol: string
  onClose: CloseModal
}

/** A modal to write a thesis on a stock, or to change the one there is. */
export function ThesisDialog({ symbol, onClose }: ThesisDialogProps) {
  // Not a suspense query: the title shows the symbol until the name is there
  const { data: stocks } = useQuery(stocksQuery(parseSymbol(symbol).market))
  const name = stocks?.find((stock) => stock.symbol === symbol)?.name ?? symbol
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
        <Editor key={symbol} symbol={symbol} onClose={onClose} />
      </SectionBoundary>
    </FormDialog>
  )
}

function Editor({ symbol, onClose }: ThesisDialogProps) {
  const stock = useStock(symbol)
  // Not a suspense query: this one reads the browser's own storage
  const theses = useTheses()
  if (!stock) return <p className="p-4">Tickwise doesn&apos;t cover {symbol}.</p>
  if (!theses) return <ThesisFormSkeleton />
  return (
    <ThesisForm
      stock={stock}
      thesis={theses.find((thesis) => thesis.symbol === symbol)}
      onClose={onClose}
    />
  )
}
