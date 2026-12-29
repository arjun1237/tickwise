import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useDeferredValue, useState } from 'react'

import { pageHead } from '@/app/page-title'
import { AlertDialog, AlertIconButton } from '@/features/alerts'
import { InstrumentInfo } from '@/features/quote'
import { Screener, TypeSwitch } from '@/features/screener'
import { WatchButton } from '@/features/watchlist'
import { symbolOfId, toAlertId } from '@/lib/alerts/alerts'
import { markets } from '@/lib/market/markets'
import { toSymbol } from '@/lib/market/symbols'
import { typeWords } from '@/lib/market/instruments'
import { marketSchema, type Market } from '@/lib/schemas/market-data'
import {
  emptyScreen,
  type Screen,
  type ScreenedInstrument,
  type ScreenedType,
} from '@/lib/screener/filters'
import {
  forOtherMarket,
  fromSearch,
  onlyType,
  toSearch,
  type ScreenSearch,
} from '@/lib/screener/link'
import { usePreferences } from '@/stores/preferences'
import { ChangingPage } from '@/ui-lib/common/changing-page'
import { ShareButton } from '@/ui-lib/common/share-button'
import { useCloseModal } from '@/ui-lib/common/use-close-modal'

/** Beside the filters. Each opens a modal over the results, and the first one counts. */
interface ScreenerSearch extends ScreenSearch {
  /** An alert to edit */
  edit?: string
  /** A stock, an ETF or a trust for a new alert */
  alert?: string
}

// The address holds the filters and their market, so a screen can be shared as a link
export const Route = createFileRoute('/screener')({
  validateSearch: ({ edit, alert, ...search }: Record<string, unknown>): ScreenerSearch => {
    const known = marketSchema.safeParse(search.market)
    // Limits only have a currency with a market
    return {
      ...(known.success
        ? toSearch(fromSearch(search, known.data), known.data)
        : onlyType(search.type)),
      edit: toAlertId(edit),
      alert: toSymbol(alert),
    }
  },
  head: pageHead('/screener'),
  component: ScreenerPage,
})

const rowAction = (instrument: ScreenedInstrument) => (
  <>
    <AlertIconButton instrument={instrument} />
    <WatchButton instrument={instrument} />
  </>
)

function ScreenerPage() {
  const { edit, alert, ...search } = Route.useSearch()
  const navigate = Route.useNavigate()
  const router = useRouter()
  const saved = usePreferences((state) => state.market)
  const chosen = search.market ?? saved
  const wanted = fromSearch(search, chosen)
  // Deferred together, so the old list stays visible with its own filters until the new one is there
  const shown = useDeferredValue(JSON.stringify({ market: chosen, screen: wanted }))
  const { market, screen } = JSON.parse(shown) as { market: Market; screen: Screen }
  /** The filters of the other types, for when the user comes back to them */
  const [left, setLeft] = useState<
    Partial<Record<ScreenedType, { market: Market; screen: Screen }>>
  >({})
  const changeType = (type: ScreenedType) => {
    setLeft({ ...left, [wanted.type]: { market: chosen, screen: wanted } })
    const next = left[type]
    const kept = next?.market === chosen ? next.screen : next && forOtherMarket(next.screen)
    void navigate({ search: toSearch(kept ?? emptyScreen(type), chosen), resetScroll: false })
  }
  const closeForm = useCloseModal(
    (options) => void navigate({ search, replace: true, resetScroll: false, ...options }),
  )
  const alertSymbol = edit ? symbolOfId(edit) : alert
  return (
    <ChangingPage
      isChanging={chosen !== market || wanted.type !== screen.type}
      label={`Loading ${chosen === market ? typeWords[wanted.type].many : markets[chosen].name}…`}
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <h1 className="text-2xl font-bold tracking-tight">Screener</h1>
        <TypeSwitch type={wanted.type} onChange={changeType} />
        {(wanted.filters.length > 0 || wanted.groups.length > 0) && (
          <ShareButton
            title={`${typeWords[wanted.type].many} that pass my filters · Tickwise`}
            // With the market, as the address leaves it out until something is chosen
            path={router.buildLocation({ to: '/screener', search: toSearch(wanted, chosen) }).href}
          />
        )}
      </div>
      <Screener
        market={market}
        screen={screen}
        action={rowAction}
        onChange={(next, isTyping = false) =>
          // Typing a limit isn't a step for the back button
          void navigate({ search: toSearch(next, market), replace: isTyping, resetScroll: false })
        }
      />
      {alertSymbol && (
        <AlertDialog
          symbol={alertSymbol}
          info={<InstrumentInfo symbol={alertSymbol} />}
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
