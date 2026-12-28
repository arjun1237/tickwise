import type { TermId } from '@/lib/glossary'
import type { Instrument, InstrumentType, Trust, TrustHolding } from '@/lib/schemas/market-data'

/** The types that have a page, and that a user can follow. In the order they are listed. */
export const coveredTypes = ['stock', 'etf', 'trust', 'index'] as const satisfies InstrumentType[]
export type CoveredType = (typeof coveredTypes)[number]
export type CoveredInstrument = Extract<Instrument, { type: CoveredType }>

/** What is saved of an instrument in the browser. */
export interface SavedInstrument {
  symbol: string
  /** Missing in what was saved while there were only stocks */
  type?: CoveredType
}

/** `noun` is for the middle of a sentence. */
export const typeWords: Record<CoveredType, { one: string; many: string; noun: string }> = {
  stock: { one: 'Stock', many: 'Stocks', noun: 'stock' },
  etf: { one: 'ETF', many: 'ETFs', noun: 'ETF' },
  trust: { one: 'Trust', many: 'REITs and InvITs', noun: 'trust' },
  index: { one: 'Index', many: 'Indices', noun: 'index' },
}

/** Where the page of an instrument is, for a link. */
export function pageOf({ symbol, type = 'stock' }: SavedInstrument) {
  switch (type) {
    case 'stock':
      return { to: '/stocks/$symbol', params: { symbol } } as const
    case 'etf':
      return { to: '/etfs/$etf', params: { etf: symbol } } as const
    case 'trust':
      return { to: '/trusts/$trust', params: { trust: symbol } } as const
    case 'index':
      return { to: '/indices/$index', params: { index: symbol } } as const
  }
}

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

/** What a trust is called, on its own or in the middle of a sentence. */
export const trustNoun = ({ kind }: Pick<Trust, 'kind'>) => (kind === 'reit' ? 'REIT' : 'InvIT')

/** What a trust mostly owns. */
export const holdingWords: Record<TrustHolding, string> = {
  offices: 'Offices',
  malls: 'Shopping malls',
  shops: 'Shops',
  warehouses: 'Warehouses',
  storage: 'Self-storage',
  healthCare: 'Homes for older people and medical buildings',
  leisure: 'Casinos and hotels',
  dataCentres: 'Data centres',
  towers: 'Mobile phone towers',
  powerLines: 'Power lines',
  roads: 'Toll roads',
}

/** The type in words, as shown beside a name. */
export function typeLabel(instrument: Instrument) {
  if (instrument.type === 'trust') return trustNoun(instrument)
  return typeWords[instrument.type].one
}
