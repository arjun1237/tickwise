import { Link } from '@tanstack/react-router'
import { ScaleIcon } from 'lucide-react'

import type { Comparable } from '@/lib/market/comparison'
import { Button } from '@/ui-lib/primitives/button'

/** Opens the comparison with this stock or ETF in it. */
export function CompareButton({ instrument }: { instrument: Comparable }) {
  return (
    <Button asChild variant="outline" size="lg">
      <Link to="/compare" search={{ stocks: instrument.symbol }}>
        <ScaleIcon />
        Compare
      </Link>
    </Button>
  )
}
