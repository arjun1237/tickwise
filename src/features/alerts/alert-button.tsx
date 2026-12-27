import { BellIcon } from 'lucide-react'

import { useAlertsIfAny } from '@/data/storage/alerts'
import type { Stock } from '@/lib/schemas/market-data'
import { SectionBoundary } from '@/ui-lib/common/section-boundary'
import { Button } from '@/ui-lib/primitives/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/ui-lib/primitives/popover'

import { AlertForm, AlertFormSkeleton } from './alert-form'
import { AlertRow } from './alert-row'

/** Opens the alerts of a stock and a form for a new one. */
export function AlertButton({ stock }: { stock: Stock }) {
  const { symbol, name } = stock
  const alerts = useAlertsIfAny().filter((alert) => alert.symbol === symbol)
  const waiting = alerts.filter(({ reached }) => !reached)
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" size="lg">
          <BellIcon className={waiting.length > 0 ? 'fill-warning text-warning' : undefined} />
          {waiting.length === 0
            ? 'Set alert'
            : `${waiting.length} ${waiting.length === 1 ? 'alert' : 'alerts'}`}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        collisionPadding={8}
        aria-label={`Alerts for ${name}`}
        className="max-h-(--radix-popover-content-available-height) w-96 max-w-(--radix-popover-content-available-width) gap-3 overflow-y-auto p-4"
      >
        {waiting.length > 0 && (
          <ul aria-label="Waiting" className="-mx-4 -mt-2 divide-y border-b">
            {waiting.map((alert) => (
              <AlertRow key={alert.id} alert={alert} />
            ))}
          </ul>
        )}
        <SectionBoundary
          errorTitle="Couldn't load the price"
          skeleton={<AlertFormSkeleton />}
          resetKey={symbol}
        >
          <AlertForm key={symbol} symbol={symbol} />
        </SectionBoundary>
      </PopoverContent>
    </Popover>
  )
}
