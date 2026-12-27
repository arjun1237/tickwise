import { Link } from '@tanstack/react-router'
import { BellIcon } from 'lucide-react'

import { useAlertsIfAny } from '@/data/storage/alerts'
import type { Stock } from '@/lib/schemas/market-data'
import { Button } from '@/ui-lib/primitives/button'

const overlay = { state: { isModal: true }, resetScroll: false } as const

const countAlerts = (count: number) => `${count} ${count === 1 ? 'alert' : 'alerts'}`

const useWaiting = (symbol: string) =>
  useAlertsIfAny().filter((alert) => alert.symbol === symbol && !alert.reached).length

/** Opens the modal for a new alert over the page of the stock, and counts those that wait. */
export function AlertButton({ stock: { symbol } }: { stock: Stock }) {
  const waiting = useWaiting(symbol)
  return (
    <Button asChild variant="outline" size="lg">
      <Link to="/stocks/$symbol" params={{ symbol }} search={{ form: 'alert' }} {...overlay}>
        <BellIcon className={waiting > 0 ? 'fill-warning text-warning' : undefined} />
        {waiting === 0 ? 'Set alert' : countAlerts(waiting)}
      </Link>
    </Button>
  )
}

/**
 * The same for a row of a list, over that list. Its route needs `alert` in the address, and keeps
 * the rest of it, such as filters.
 */
export function AlertIconButton({ stock: { symbol, name } }: { stock: Stock }) {
  const waiting = useWaiting(symbol)
  const text = waiting === 0 ? 'Set alert' : countAlerts(waiting)
  return (
    <Button asChild variant="ghost" size="icon">
      <Link
        to="."
        search={(current) => ({ ...current, alert: symbol })}
        aria-label={`${text}: ${name}`}
        title={text}
        {...overlay}
      >
        <BellIcon className={waiting > 0 ? 'fill-warning text-warning' : undefined} />
      </Link>
    </Button>
  )
}
