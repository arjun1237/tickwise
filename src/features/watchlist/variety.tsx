import { useMemo } from 'react'

import { formatRoughShare } from '@/lib/format/numbers'
import { explain } from '@/lib/glossary'
import { ALIKE, mostAlike } from '@/lib/market/watching'
import { HelpTip } from '@/ui-lib/common/help-tip'
import type { Candle, Stock } from '@/lib/schemas/market-data'
import { cn } from '@/ui-lib/utils'

import { varietyHeight } from './layout'

/** From this share on, one sector decides how the whole list does. */
const ONE_SIDED = 0.5

/** Whether the stocks differ enough, or are the same bet several times. */
export function Variety({ rows }: { rows: { stock: Stock; candles: Candle[] }[] }) {
  const sectors = useMemo(() => {
    const counts = new Map<string, number>()
    for (const { stock } of rows) counts.set(stock.sector, (counts.get(stock.sector) ?? 0) + 1)
    return [...counts].sort(([, a], [, b]) => b - a)
  }, [rows])
  const alike = useMemo(() => mostAlike(rows.map(({ candles }) => candles)), [rows])
  const [sector, count] = sectors[0]!
  const isOneSided = count > 1 && count / rows.length >= ONE_SIDED

  return (
    <div className={cn('grid content-start gap-1.5 border-t px-4 py-3 text-sm', varietyHeight)}>
      <div className="flex items-center gap-1.5">
        <h3 className="font-semibold">How varied are these stocks?</h3>
        <HelpTip terms={explain('sector', 'sameWay')} />
      </div>
      <p className="text-secondary-foreground">
        {isOneSided ? (
          <>
            <strong className="font-semibold text-warning">Mostly one sector:</strong> {count} of{' '}
            {rows.length} are in {sector}, so the same news can move them all.{' '}
          </>
        ) : (
          `${rows.length} stocks from ${sectors.length} sectors. `
        )}
        {alike && (
          <>
            {rows[alike.pair[0]]!.stock.name} and {rows[alike.pair[1]]!.stock.name} are the most
            alike: they moved the same way on {formatRoughShare(alike.share)} of days in the last
            year. {alike.share >= ALIKE ? 'That is almost like one stock.' : '50% would be chance.'}
          </>
        )}
      </p>
    </div>
  )
}
