import { Link } from '@tanstack/react-router'
import { BellIcon } from 'lucide-react'

import { useAlertsIfAny } from '@/data/storage/alerts'
import type { Stock } from '@/lib/schemas/market-data'
import { Button } from '@/ui-lib/primitives/button'

/** Opens the modal for a new alert on the page of the stock, and counts those that wait. */
export function AlertButton({ stock: { symbol } }: { stock: Stock }) {
  const waiting = useAlertsIfAny().filter((alert) => alert.symbol === symbol && !alert.reached)
  return (
    <Button asChild variant="outline" size="lg">
      <Link
        to="/stocks/$symbol"
        params={{ symbol }}
        search={{ form: 'alert' }}
        state={{ isModal: true }}
        resetScroll={false}
      >
        <BellIcon className={waiting.length > 0 ? 'fill-warning text-warning' : undefined} />
        {waiting.length === 0
          ? 'Set alert'
          : `${waiting.length} ${waiting.length === 1 ? 'alert' : 'alerts'}`}
      </Link>
    </Button>
  )
}
