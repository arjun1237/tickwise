import { useNavigate } from '@tanstack/react-router'

import { useMarketQuotes } from '@/data/queries/market-quotes'
import { heatColour } from '@/lib/color'
import { formatAmount, formatPercent, formatPrice } from '@/lib/format/numbers'
import { companyValue, dayChange, groupBySector } from '@/lib/market/overview'
import { parseSymbol } from '@/lib/market/symbols'
import type { Market } from '@/lib/schemas/market-data'
import { useChartColors } from '@/ui-lib/charts/colors'
import { Treemap } from '@/ui-lib/charts/treemap'

export default function HeatmapChart({ market }: { market: Market }) {
  const navigate = useNavigate()
  const { up, down, tile } = useChartColors()
  const sectors = groupBySector(useMarketQuotes(market))

  const summary = sectors.map(({ sector, change }) => `${sector} ${formatPercent(change)}`)
  return (
    <Treemap
      label={`Today's move by sector: ${summary.join(', ')}`}
      groups={sectors.map(({ sector, change, rows }) => ({
        name: `${sector}  ${formatPercent(change)}`,
        items: rows.map((row) => {
          const { stock, quote } = row
          const move = dayChange(quote)
          return {
            id: stock.symbol,
            name: parseSymbol(stock.symbol).ticker,
            detail: formatPercent(move),
            tooltip: [
              stock.name,
              `${formatPrice(quote.price, market)}  ${formatPercent(move)}`,
              `Company value ${formatAmount(stock.sharesOutstanding * quote.price, market)}`,
            ].join('\n'),
            size: companyValue(row),
            colour: heatColour(move, { up, down, flat: tile }),
          }
        }),
      }))}
      onSelect={(symbol) => void navigate({ to: '/stocks/$symbol', params: { symbol } })}
    />
  )
}
