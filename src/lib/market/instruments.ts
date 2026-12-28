import type { TermId } from '@/lib/glossary'
import type { Instrument } from '@/lib/schemas/market-data'

const indexTerms: Record<string, TermId> = {
  'NSE:NIFTY': 'nifty',
  'BSE:SENSEX': 'sensex',
  'NSE:BANKNIFTY': 'bankNifty',
  'SP:SPX': 'sp500',
  'NASDAQ:IXIC': 'nasdaqComposite',
  'DJ:DJI': 'dowJones',
}

/** The glossary entries that explain an index: its own, if there is one, and what an index is. */
export function termsOfIndex(symbol: string): TermId[] {
  const term = indexTerms[symbol]
  return term ? [term, 'index'] : ['index']
}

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
