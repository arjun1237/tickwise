import type { TermId } from '@/lib/glossary'
import type { FilterKind } from '@/lib/screener/filters'
import type { ScreenIdeaId } from '@/lib/screener/ideas'

/** What a filter is good for, for beginners, and the terms behind it. */
export const filterWords: Record<FilterKind, { help: string; terms: TermId[] }> = {
  marketCap: { help: 'What the whole company is worth.', terms: ['marketCap'] },
  priceToEarnings: {
    help: 'How much you pay for each unit of yearly profit. Lower is cheaper.',
    terms: ['pe'],
  },
  sectorPremium: {
    help: 'Below 0% costs less than is usual in its sector.',
    terms: ['peAgainstSector', 'median'],
  },
  returnOnEquity: {
    help: "How much profit it makes with its owners' money. Higher is better.",
    terms: ['roe'],
  },
  debtToEquity: {
    help: "What it borrowed compared with its owners' money. Lower is safer.",
    terms: ['debtToEquity'],
  },
  earningsGrowth: {
    help: 'How fast the profit per share grew a year, over 3 years.',
    terms: ['epsGrowth', 'eps'],
  },
  profitRises: {
    help: 'In how many of the last 10 years the profit was higher than the year before.',
    terms: ['netProfit'],
  },
  dividendYield: {
    help: 'The yearly dividend as a part of the price.',
    terms: ['dividendYield'],
  },
  today: { help: 'How far the price moved since the last close.', terms: ['previousClose'] },
  month: { help: 'How far the price moved in 30 days.', terms: [] },
  year: { help: 'How far the price moved in 365 days, without dividends.', terms: [] },
  belowHigh: {
    help: 'How far the price is below its highest of the year. 0% is at the high.',
    terms: ['yearRange'],
  },
  aboveLow: {
    help: 'How far the price is above its lowest of the year. 0% is at the low.',
    terms: ['yearRange'],
  },
  average50: {
    help: 'Above 0%, the price is higher than its average of about 10 weeks.',
    terms: ['sma', 'trend'],
  },
  average200: {
    help: 'Above 0%, the price is higher than its average of about 10 months.',
    terms: ['sma', 'trend'],
  },
  rsi: {
    help: 'From 0 to 100. Below 30 it fell fast, above 70 it rose fast.',
    terms: ['rsi', 'momentum'],
  },
  macd: {
    help: 'Above its signal line, the price is gaining pace.',
    terms: ['macd', 'momentum'],
  },
}

/** What a screen to start from looks for, and what it can get wrong. */
export const ideaWords: Record<ScreenIdeaId, { name: string; looksFor: string; canMiss: string }> =
  {
    steady: {
      name: 'Steady earners',
      looksFor: 'Good returns, little debt, and a profit that rose in most years.',
      canMiss:
        'Banks and insurers are left out, as their debt says little. Steady companies are often expensive too.',
    },
    cheaper: {
      name: 'Cheaper than their sector',
      looksFor: 'Companies that earn well but cost less than others in their sector.',
      canMiss:
        'A low price can have a good reason, such as a profit that is expected to fall. Sectors with fewer than three companies are left out.',
    },
    growing: {
      name: 'Growing profits',
      looksFor: 'Profit per share that grew fast over three years, with good returns.',
      canMiss: 'Fast growth rarely lasts, and the price may already count on it.',
    },
    dividends: {
      name: 'Pays dividends',
      looksFor: 'A dividend above what is usual, from a profit that rose in most years.',
      canMiss: 'A yield also rises when the price falls, and a dividend can be cut.',
    },
    rising: {
      name: 'Rising trend',
      looksFor: 'Prices above their averages and close to the high of the year.',
      canMiss: 'It looks at prices only, not at the company. Trends end without a warning.',
    },
    dip: {
      name: 'Dip in a rising trend',
      looksFor: 'Prices above their long average that fell lately.',
      canMiss: 'The fall can go on. A dip and the start of a long fall look the same at first.',
    },
  }
