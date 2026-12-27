import { Link } from '@tanstack/react-router'
import { useState, type ReactNode } from 'react'

import { useLiveQuotes } from '@/data/queries/quotes'
import { markAlertsSeen, saveAlert, useAlerts } from '@/data/storage/alerts'
import { expiresAt, type Alert } from '@/lib/alerts/alerts'
import { describeHit } from '@/lib/alerts/words'
import { formatPercent, formatPrice, formatShare } from '@/lib/format/numbers'
import { formatCandleTime } from '@/lib/format/times'
import { explain } from '@/lib/glossary'
import { dayChange } from '@/lib/market/overview'
import { parseSymbol } from '@/lib/market/symbols'
import type { Market } from '@/lib/schemas/market-data'
import { HelpTip } from '@/ui-lib/common/help-tip'
import { Panel } from '@/ui-lib/common/panel'
import { SectionBoundary } from '@/ui-lib/common/section-boundary'
import { Button } from '@/ui-lib/primitives/button'
import { Skeleton } from '@/ui-lib/primitives/skeleton'

import { AlertForm, AlertFormSkeleton } from './alert-form'
import { AlertRow } from './alert-row'
import { NotifySwitch } from './notify-switch'
import { useNames } from './use-names'

interface AlertsProps {
  /** Its alerts come first */
  market: Market
  /** Shows the form for this stock */
  stock?: string
  onClose: () => void
  /** To choose a stock for a new alert */
  search: ReactNode
}

/** Every alert: those that were reached, those that wait, and a form for new ones. */
export function Alerts(props: AlertsProps) {
  return (
    <SectionBoundary errorTitle="Couldn't open your alerts" skeleton={<AlertsSkeleton />}>
      <SavedAlerts {...props} />
    </SectionBoundary>
  )
}

const AlertsSkeleton = () => (
  <div className="grid gap-4">
    <Skeleton className="h-11 sm:w-80" />
    <Skeleton className="h-60" />
  </div>
)

function SavedAlerts({ market, stock, onClose, search }: AlertsProps) {
  // Not a suspense query: this one reads the browser's own storage
  const alerts = useAlerts()
  const [now] = useState(() => Date.now())
  const [deleted, setDeleted] = useState<Alert | null>(null)
  const nameOf = useNames([
    ...(alerts ?? []).map(({ symbol }) => symbol),
    ...(stock ? [stock] : []),
    ...(deleted ? [deleted.symbol] : []),
  ])
  if (!alerts) return <AlertsSkeleton />

  const isOfMarket = ({ symbol }: Alert) => parseSymbol(symbol).market === market
  const sorted = [...alerts.filter(isOfMarket), ...alerts.filter((alert) => !isOfMarket(alert))]
  const reached = sorted
    .filter((alert) => alert.reached)
    .sort((a, b) => Number(!!a.isSeen) - Number(!!b.isSeen))
  const waiting = sorted.filter((alert) => !alert.reached && expiresAt(alert) >= now)
  const expired = sorted.filter((alert) => !alert.reached && expiresAt(alert) < now)
  const unseen = reached.filter(({ isSeen }) => !isSeen)

  const row = (alert: Alert, says: ReactNode) => (
    <AlertRow
      key={alert.id}
      alert={alert}
      name={<StockLink symbol={alert.symbol} name={nameOf(alert.symbol)} />}
      onDeleted={setDeleted}
    >
      {says}
    </AlertRow>
  )
  return (
    <div className="grid grid-cols-1 gap-4">
      {search}
      {deleted && !alerts.some(({ id }) => id === deleted.id) && (
        <Undo
          key={deleted.id}
          alert={deleted}
          name={nameOf(deleted.symbol)}
          onClose={() => setDeleted(null)}
        />
      )}
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="grid grid-cols-1 gap-4">
          {reached.length > 0 && (
            <Panel title="Reached" note="A level you set, not a signal to buy or sell">
              <ul className="divide-y">
                {reached.map((alert) =>
                  row(
                    alert,
                    <p className="text-xs text-secondary-foreground">
                      {!alert.isSeen && <strong className="text-warning">New. </strong>}
                      {describeHit(alert, alert.reached!)}
                    </p>,
                  ),
                )}
              </ul>
              {unseen.length > 0 && (
                <div className="border-t px-4 py-2.5">
                  <Button
                    variant="outline"
                    onClick={() => void markAlertsSeen(unseen.map(({ id }) => id))}
                  >
                    Mark as seen
                  </Button>
                </div>
              )}
            </Panel>
          )}
          <Panel title="Waiting" help={<HelpTip terms={explain('alert')} />}>
            {waiting.length === 0 ? (
              <p className="px-4 py-10 text-center text-sm text-muted-foreground">
                {alerts.length === 0
                  ? 'No alerts yet. Choose a stock above and a price that would make you look again, instead of checking it every day.'
                  : 'No alert is waiting.'}
              </p>
            ) : (
              <ul className="divide-y">
                {waiting.map((alert) =>
                  row(
                    alert,
                    <SectionBoundary
                      errorTitle="Couldn't load the price"
                      skeleton={<Skeleton className="h-4 w-60" />}
                    >
                      <Distance alert={alert} />
                    </SectionBoundary>,
                  ),
                )}
              </ul>
            )}
          </Panel>
          {expired.length > 0 && (
            <Panel title="Expired" note="Not reached within a year">
              <ul className="divide-y">{expired.map((alert) => row(alert, null))}</ul>
            </Panel>
          )}
        </div>
        {/* On narrow screens, the form comes before the lists and the explanation after them */}
        <div className="grid grid-cols-1 gap-4 max-lg:contents">
          {stock && (
            <Panel title={`New alert for ${nameOf(stock)}`} className="max-lg:order-first">
              <div className="grid grid-cols-1 gap-2 p-4">
                <SectionBoundary
                  errorTitle="Couldn't load the price"
                  skeleton={<AlertFormSkeleton />}
                  resetKey={stock}
                >
                  <AlertForm key={stock} symbol={stock} />
                </SectionBoundary>
                <Button variant="ghost" className="justify-self-start" onClick={onClose}>
                  Close
                </Button>
              </div>
            </Panel>
          )}
          <NotifySwitch />
        </div>
      </div>
    </div>
  )
}

const StockLink = ({ symbol, name }: { symbol: string; name: string }) => (
  <p className="text-xs text-muted-foreground">
    <Link
      to="/stocks/$symbol"
      params={{ symbol }}
      className="rounded-sm text-sm text-foreground outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
    >
      {name}
    </Link>{' '}
    <span className="font-mono">{symbol}</span>
  </p>
)

/** Where the price is now, compared with what the alert waits for. */
function Distance({ alert }: { alert: Alert }) {
  const { market } = parseSymbol(alert.symbol)
  const quote = useLiveQuotes([alert.symbol])[0]!
  return (
    <p className="text-xs text-secondary-foreground">
      {alert.kind === 'price' ? (
        <>
          Now <span className="font-mono">{formatPrice(quote.price, market)}</span>,{' '}
          {formatShare(Math.abs(alert.level / quote.price - 1))} away
        </>
      ) : (
        <>
          Today <span className="font-mono">{formatPercent(dayChange(quote))}</span>
        </>
      )}
      <span className="text-muted-foreground">
        {' '}
        · Set on {formatCandleTime(alert.createdAt, '1D', market)}
      </span>
    </p>
  )
}

function Undo({ alert, name, onClose }: { alert: Alert; name: string; onClose: () => void }) {
  const [hasFailed, setFailed] = useState(false)
  return (
    <div
      role="status"
      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-card px-4 py-2 text-sm"
    >
      <p>{hasFailed ? "Couldn't put it back. Try again." : `An alert for ${name} was deleted.`}</p>
      <div className="flex gap-2">
        <Button
          variant="outline"
          onClick={() => void saveAlert(alert).then(onClose, () => setFailed(true))}
        >
          Undo
        </Button>
        <Button variant="ghost" onClick={onClose}>
          Close
        </Button>
      </div>
    </div>
  )
}
