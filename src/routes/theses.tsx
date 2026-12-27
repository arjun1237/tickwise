import { createFileRoute } from '@tanstack/react-router'

import { pageTitle } from '@/app/page-title'
import { StockSearch } from '@/features/search'
import { Theses } from '@/features/thesis'
import { symbolPattern } from '@/lib/market/symbols'
import { usePreferences } from '@/stores/preferences'
import { useCloseModal } from '@/ui-lib/common/use-close-modal'

interface ThesesSearch {
  /** Shows the thesis on this stock, or the form to write one */
  stock?: string
  /** Opens the form for this stock, over whatever is shown */
  edit?: string
}

const toSymbol = (value: unknown) =>
  typeof value === 'string' && symbolPattern.test(value) ? value : undefined

export const Route = createFileRoute('/theses')({
  validateSearch: (search: Record<string, unknown>): ThesesSearch => {
    const stock = toSymbol(search.stock)
    // Older addresses have `edit=true` beside the stock
    return { stock, edit: search.edit === true ? stock : toSymbol(search.edit) }
  },
  head: pageTitle('Thesis Tracker'),
  component: ThesesPage,
})

function ThesesPage() {
  const { stock, edit } = Route.useSearch()
  const navigate = Route.useNavigate()
  const market = usePreferences((state) => state.market)
  const openForm = (symbol: string) =>
    void navigate({
      search: { stock, edit: symbol },
      state: { isModal: true },
      resetScroll: false,
    })
  const closeForm = useCloseModal((options) => {
    const search = edit ? { stock } : {}
    void navigate({ search, replace: true, resetScroll: false, ...options })
  })
  return (
    <div className="grid grid-cols-1 gap-4">
      <h1 className="text-2xl font-bold tracking-tight">Thesis Tracker</h1>
      <Theses
        market={market}
        stock={stock}
        editing={edit}
        onEdit={openForm}
        onCloseForm={closeForm}
        onShowAll={() => void navigate({ search: {} })}
        search={(exclude) => (
          <StockSearch
            label="Start a thesis on"
            className="w-full text-left sm:w-80"
            market={market}
            exclude={exclude}
            onSelect={openForm}
          />
        )}
      />
    </div>
  )
}
