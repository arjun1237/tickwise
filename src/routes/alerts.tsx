import { createFileRoute } from '@tanstack/react-router'

import { pageTitle } from '@/app/page-title'
import { Alerts } from '@/features/alerts'
import { StockSearch } from '@/features/search'
import { symbolPattern } from '@/lib/market/symbols'
import { usePreferences } from '@/stores/preferences'
import { useCloseModal } from '@/ui-lib/common/use-close-modal'

interface AlertsSearch {
  /** Opens the form for this stock */
  stock?: string
}

export const Route = createFileRoute('/alerts')({
  validateSearch: ({ stock }: Record<string, unknown>): AlertsSearch =>
    typeof stock === 'string' && symbolPattern.test(stock) ? { stock } : {},
  head: pageTitle('Alerts'),
  component: AlertsPage,
})

function AlertsPage() {
  const { stock } = Route.useSearch()
  const navigate = Route.useNavigate()
  const market = usePreferences((state) => state.market)
  const closeForm = useCloseModal(
    (options) => void navigate({ search: {}, replace: true, resetScroll: false, ...options }),
  )
  return (
    <div className="grid grid-cols-1 gap-4">
      <h1 className="text-2xl font-bold tracking-tight">Alerts</h1>
      <Alerts
        market={market}
        stock={stock}
        onClose={closeForm}
        search={
          <StockSearch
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
