import { Skeleton } from '@/ui-lib/primitives/skeleton'

import { FIRST_TRADES, receiptGrid, receiptTiles, TRADE_ROW, tileSize } from './layout'

export function ReceiptSkeleton() {
  return (
    <div className={receiptGrid}>
      <div className="grid content-start gap-4">
        <Skeleton className="h-16" />
        <Skeleton className="h-36" />
        <div className={receiptTiles}>
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className={tileSize} />
          ))}
        </div>
      </div>
      <div className="grid content-start gap-3">
        <Skeleton className="h-5 w-32" />
        <Skeleton style={{ height: `calc(${TRADE_ROW} * ${FIRST_TRADES + 1})` }} />
      </div>
    </div>
  )
}
