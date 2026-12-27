import { createFileRoute } from '@tanstack/react-router'

import { pageTitle } from '@/app/page-title'
import { AlertDialog, AlertIconButton } from '@/features/alerts'
import { ThesisDialog, ThesisIconButton } from '@/features/thesis'
import { Watchlist } from '@/features/watchlist'
import { symbolOfId, toAlertId } from '@/lib/alerts/alerts'
import { toSymbol } from '@/lib/market/symbols'
import type { Stock } from '@/lib/schemas/market-data'
import { usePreferences } from '@/stores/preferences'
import { useCloseModal } from '@/ui-lib/common/use-close-modal'

/** Each opens a modal over the list. The first one counts. */
interface WatchlistSearch {
  /** An alert to edit */
  edit?: string
  /** A stock for a new alert */
  alert?: string
  /** A stock for a thesis */
  thesis?: string
}

export const Route = createFileRoute('/watchlist')({
  validateSearch: ({ edit, alert, thesis }: Record<string, unknown>): WatchlistSearch => ({
    edit: toAlertId(edit),
    alert: toSymbol(alert),
    thesis: toSymbol(thesis),
  }),
  head: pageTitle('Watchlist'),
  component: WatchlistPage,
})

const rowAction = (stock: Stock) => (
  <>
    <AlertIconButton stock={stock} />
    <ThesisIconButton stock={stock} />
  </>
)

function WatchlistPage() {
  const { edit, alert, thesis } = Route.useSearch()
  const navigate = Route.useNavigate()
  const market = usePreferences((state) => state.market)
  const closeForm = useCloseModal(
    (options) => void navigate({ search: {}, replace: true, resetScroll: false, ...options }),
  )
  const alertStock = edit ? symbolOfId(edit) : alert
  return (
    <div className="grid grid-cols-1 gap-4">
      <h1 className="text-2xl font-bold tracking-tight">Watchlist</h1>
      <Watchlist market={market} action={rowAction} />
      {alertStock ? (
        <AlertDialog
          symbol={alertStock}
          editing={edit}
          onEdit={(id) =>
            void navigate({ search: { edit: id }, replace: true, state: true, resetScroll: false })
          }
          onClose={closeForm}
        />
      ) : (
        thesis && <ThesisDialog symbol={thesis} onClose={closeForm} />
      )}
    </div>
  )
}
