import { useNavigate } from '@tanstack/react-router'

import { AlertDialog } from '@/features/alerts'
import { InstrumentInfo } from '@/features/quote'
import { ThesisDialog } from '@/features/thesis'
import { toAlertId } from '@/lib/alerts/alerts'
import { useCloseModal } from '@/ui-lib/common/use-close-modal'

/** For the address of the page of a stock, an ETF, a trust or an index. */
export interface FormSearch {
  /** Opens a modal over the page */
  form?: 'thesis' | 'alert'
  /** The alert to edit in it, instead of a new one */
  edit?: string
}

export function parseFormSearch({ form, edit }: Record<string, unknown>): FormSearch {
  if (form === 'alert') return { form, edit: toAlertId(edit) }
  return form === 'thesis' ? { form } : {}
}

/** The modals that the buttons at the top of such a page open. */
export function InstrumentForms({ symbol, form, edit }: FormSearch & { symbol: string }) {
  const navigate = useNavigate()
  const close = useCloseModal(
    (options) =>
      void navigate({ to: '.', search: {}, replace: true, resetScroll: false, ...options }),
  )
  const info = <InstrumentInfo symbol={symbol} />
  if (form === 'thesis') return <ThesisDialog symbol={symbol} info={info} onClose={close} />
  if (form !== 'alert') return null
  return (
    <AlertDialog
      symbol={symbol}
      info={info}
      editing={edit}
      onEdit={(id) =>
        void navigate({
          to: '.',
          search: { form, edit: id },
          replace: true,
          state: true,
          resetScroll: false,
        })
      }
      onClose={close}
    />
  )
}
