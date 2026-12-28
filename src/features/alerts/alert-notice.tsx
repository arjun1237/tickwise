import { Link, useLocation } from '@tanstack/react-router'
import { BellRingIcon } from 'lucide-react'
import { useState } from 'react'

import { useNames } from '@/data/queries/instruments'
import { useAlertsIfAny } from '@/data/storage/alerts'
import { describeHit } from '@/lib/alerts/words'
import { useAlertSettings } from '@/stores/alerts'
import { CountBadge } from '@/ui-lib/common/count-badge'
import { Notice } from '@/ui-lib/common/notice'
import { Button } from '@/ui-lib/primitives/button'

import { notify } from './notification'
import { useAlertWatch } from './use-alert-watch'

/** How many alerts were reached that the user hasn't looked at. */
export function AlertBadge() {
  const count = useAlertsIfAny().filter(({ reached, isSeen }) => reached && !isSeen).length
  return <CountBadge count={count} meaning={`${count} reached`} />
}

/**
 * Watches the alerts and says on any page that one was reached. Closing it lasts until the next
 * visit, as the alert stays on its page until the user marks it as seen.
 */
export function AlertNotice() {
  const alerts = useAlertsIfAny()
  const notifies = useAlertSettings((state) => state.notifies)
  const [closed, setClosed] = useState<string[]>([])
  const isOnPage = useLocation({ select: ({ pathname }) => pathname.startsWith('/alerts') })
  const nameOf = useNames(alerts.map(({ symbol }) => symbol))
  useAlertWatch(alerts, (alert, hit) => {
    if (notifies) notify(nameOf(alert.symbol), alert, hit)
  })

  const keyOf = (id: string, at: number) => `${id} ${at}`
  const news = alerts.flatMap((alert) =>
    alert.reached && !alert.isSeen && !closed.includes(keyOf(alert.id, alert.reached.at))
      ? [{ alert, reached: alert.reached }]
      : [],
  )
  const first = news[0]
  return (
    // Always there, as screen readers only announce what changes inside
    <div role="status" aria-label="Alerts">
      {first && !isOnPage && (
        <Notice
          icon={BellRingIcon}
          onClose={() =>
            setClosed([...closed, ...news.map(({ alert, reached }) => keyOf(alert.id, reached.at))])
          }
        >
          {news.length === 1 ? (
            <>
              <p className="font-semibold">{nameOf(first.alert.symbol)}: alert reached</p>
              <p className="text-secondary-foreground">
                {describeHit(first.alert, first.reached)}.
              </p>
              {first.alert.note && (
                <p className="break-words text-secondary-foreground">
                  Your note: {first.alert.note}
                </p>
              )}
            </>
          ) : (
            <p className="font-semibold">{news.length} of your alerts were reached</p>
          )}
          <Button asChild variant="outline" className="mt-1">
            <Link to="/alerts">Look at your alerts</Link>
          </Button>
        </Notice>
      )}
    </div>
  )
}
