import { Link } from '@tanstack/react-router'
import { ScaleIcon } from 'lucide-react'

import type { Comparable } from '@/lib/market/comparison'
import { menuItem } from '@/ui-lib/common/menu-item'
import { Button } from '@/ui-lib/primitives/button'

/** Opens the comparison with this one in it. For a `MoreMenu`. */
export function CompareButton({ instrument }: { instrument: Comparable }) {
  return (
    <Button asChild {...menuItem}>
      <Link to="/compare" search={{ stocks: instrument.symbol }}>
        <ScaleIcon />
        Compare
      </Link>
    </Button>
  )
}
