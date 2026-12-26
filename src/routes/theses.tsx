import { createFileRoute } from '@tanstack/react-router'

import { pageTitle } from '@/app/page-title'
import { StockSearch } from '@/features/search'
import { Theses } from '@/features/thesis'
import { symbolPattern } from '@/lib/market/symbols'
import { usePreferences } from '@/stores/preferences'

interface ThesesSearch {
  /** Shows the thesis on this stock, or the form to write one */
  stock?: string
  edit?: true
}

export const Route = createFileRoute('/theses')({
  validateSearch: ({ stock, edit }: Record<string, unknown>): ThesesSearch =>
    typeof stock === 'string' && symbolPattern.test(stock)
      ? { stock, edit: edit === true || undefined }
      : {},
  head: pageTitle('Thesis Tracker'),
  component: ThesesPage,
})

function ThesesPage() {
  const { stock, edit = false } = Route.useSearch()
  const navigate = Route.useNavigate()
  const market = usePreferences((state) => state.market)
  const open = (symbol?: string, isEditing = false) =>
    void navigate({ search: symbol ? { stock: symbol, edit: isEditing || undefined } : {} })
  return (
    <div className="grid grid-cols-1 gap-4">
      <h1 className="text-2xl font-bold tracking-tight">Thesis Tracker</h1>
      <Theses
        market={market}
        stock={stock}
        isEditing={edit}
        onOpen={open}
        search={(exclude) => (
          <StockSearch
            label="Start a thesis on"
            className="w-full text-left sm:w-80"
            market={market}
            exclude={exclude}
            onSelect={(symbol) => open(symbol)}
          />
        )}
      />
    </div>
  )
}
