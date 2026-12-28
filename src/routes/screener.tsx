import { createFileRoute } from '@tanstack/react-router'
import { useDeferredValue } from 'react'

import { pageTitle } from '@/app/page-title'
import { AlertDialog, AlertIconButton } from '@/features/alerts'
import { InstrumentInfo } from '@/features/quote'
import { Screener } from '@/features/screener'
import { WatchButton } from '@/features/watchlist'
import { symbolOfId, toAlertId } from '@/lib/alerts/alerts'
import { markets } from '@/lib/market/markets'
import { toSymbol } from '@/lib/market/symbols'
import { marketSchema, type Stock } from '@/lib/schemas/market-data'
import { fromSearch, toSearch, type ScreenSearch } from '@/lib/screener/link'
import { usePreferences } from '@/stores/preferences'
import { ChangingPage } from '@/ui-lib/common/changing-page'
import { useCloseModal } from '@/ui-lib/common/use-close-modal'

/** Beside the filters. Each opens a modal over the results, and the first one counts. */
interface ScreenerSearch extends ScreenSearch {
  /** An alert to edit */
  edit?: string
  /** A stock for a new alert */
  alert?: string
}

// The address holds the filters and their market, so a screen can be shared as a link
export const Route = createFileRoute('/screener')({
  validateSearch: ({
    market,
    sectors,
    filters,
    edit,
    alert,
  }: Record<string, unknown>): ScreenerSearch => {
    const known = marketSchema.safeParse(market)
    // Limits only have a currency with a market
    return {
      ...(known.success && toSearch(fromSearch(sectors, filters, known.data), known.data)),
      edit: toAlertId(edit),
      alert: toSymbol(alert),
    }
  },
  head: pageTitle('Screener'),
  component: ScreenerPage,
})

const rowAction = (stock: Stock) => (
  <>
    <AlertIconButton instrument={stock} />
    <WatchButton instrument={stock} />
  </>
)

function ScreenerPage() {
  const { edit, alert, ...search } = Route.useSearch()
  const navigate = Route.useNavigate()
  const saved = usePreferences((state) => state.market)
  const chosen = search.market ?? saved
  // Deferred together, so the old market stays visible with its own filters until the new one is there
  const shown = useDeferredValue(`${chosen}|${search.sectors ?? ''}|${search.filters ?? ''}`)
  const [market, sectors, filters] = shown.split('|') as [typeof chosen, string, string]
  const closeForm = useCloseModal(
    (options) => void navigate({ search, replace: true, resetScroll: false, ...options }),
  )
  const alertStock = edit ? symbolOfId(edit) : alert
  return (
    <ChangingPage isChanging={chosen !== market} label={`Loading ${markets[chosen].name}…`}>
      <h1 className="text-2xl font-bold tracking-tight">Screener</h1>
      <Screener
        market={market}
        screen={fromSearch(sectors, filters, market)}
        action={rowAction}
        onChange={(screen, isTyping = false) =>
          // Typing a limit isn't a step for the back button
          void navigate({ search: toSearch(screen, market), replace: isTyping, resetScroll: false })
        }
      />
      {alertStock && (
        <AlertDialog
          symbol={alertStock}
          info={<InstrumentInfo symbol={alertStock} />}
          editing={edit}
          onEdit={(id) =>
            void navigate({
              search: { ...search, edit: id },
              replace: true,
              state: true,
              resetScroll: false,
            })
          }
          onClose={closeForm}
        />
      )}
    </ChangingPage>
  )
}
