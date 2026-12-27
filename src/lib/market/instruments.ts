import type { Instrument } from '@/lib/schemas/market-data'

/** The type in words, as shown beside a name. */
export function typeLabel(instrument: Instrument) {
  switch (instrument.type) {
    case 'stock':
      return 'Stock'
    case 'index':
      return 'Index'
    case 'etf':
      return 'ETF'
    case 'trust':
      return instrument.kind === 'reit' ? 'REIT' : 'InvIT'
  }
}
