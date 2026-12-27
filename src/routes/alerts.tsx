import { createFileRoute } from '@tanstack/react-router'

import { pageTitle } from '@/app/page-title'
import { Alerts } from '@/features/alerts'
import { StockInfo } from '@/features/quote'
import { InstrumentSearch } from '@/features/search'
import { toAlertId } from '@/lib/alerts/alerts'
import { toSymbol } from '@/lib/market/symbols'
import { usePreferences } from '@/stores/preferences'
import { useCloseModal } from '@/ui-lib/common/use-close-modal'

interface AlertsSearch {
  /** Opens the form for this stock */
  stock?: string
  /** Opens the form with this alert */
  edit?: string
}

export const Route = createFileRoute('/alerts')({
  validateSearch: ({ stock, edit }: Record<string, unknown>): AlertsSearch => ({
    stock: toSymbol(stock),
    edit: toAlertId(edit),
  }),
  head: pageTitle('Alerts'),
  component: AlertsPage,
})

function AlertsPage() {
  const { stock, edit } = Route.useSearch()
  const navigate = Route.useNavigate()
  const market = usePreferences((state) => state.market)
  const closeForm = useCloseModal(
    (options) => void navigate({ search: {}, replace: true, resetScroll: false, ...options }),
  )
  const openAlert = (id: string) => {
    const isOpen = stock !== undefined || edit !== undefined
    void navigate({
      search: { edit: id },
      // From the modal for a new alert, which it replaces
      replace: isOpen,
      state: isOpen ? true : { isModal: true },
      resetScroll: false,
    })
  }
  return (
    <div className="grid grid-cols-1 gap-4">
      <h1 className="text-2xl font-bold tracking-tight">Alerts</h1>
      <Alerts
        market={market}
        stock={stock}
        editing={edit}
        onEdit={openAlert}
        onClose={closeForm}
        stockInfo={(symbol) => <StockInfo symbol={symbol} />}
        search={
          <InstrumentSearch
            label="Set an alert for"
            className="w-full text-left sm:w-80"
            market={market}
            onSelect={(symbol) =>
              void navigate({
                search: { stock: symbol },
                state: { isModal: true },
                resetScroll: false,
              })
            }
          />
        }
      />
    </div>
  )
}
