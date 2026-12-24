import { Link } from '@tanstack/react-router'
import { ScaleIcon } from 'lucide-react'

import type { Stock } from '@/lib/schemas/market-data'
import { Button } from '@/ui-lib/primitives/button'

/** Opens the comparison with this stock in it. */
export function CompareButton({ stock }: { stock: Stock }) {
  return (
    <Button asChild variant="outline" size="lg">
      <Link to="/compare" search={{ stocks: stock.symbol }}>
        <ScaleIcon />
        Compare
      </Link>
    </Button>
  )
}
