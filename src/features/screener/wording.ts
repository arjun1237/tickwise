import type { TermId } from '@/lib/glossary'
import { typeWords } from '@/lib/market/instruments'
import type { EtfHolding, Market } from '@/lib/schemas/market-data'
import type { FilterKind, ScreenedType } from '@/lib/screener/filters'
import type { ScreenIdeaId } from '@/lib/screener/ideas'

/** For the middle of a sentence. Gets an s for more than one. */
export function nounOf(type: ScreenedType, market: Market) {
  // The US has no InvITs, and there a trust is something else
  if (type === 'trust') return market === 'US' ? 'REIT' : 'trust'
  return typeWords[type].noun
}

/** What the groups of a type are called, and what they are about if that needs saying. */
export const groupTexts: Record<ScreenedType, { groups: string; about?: string }> = {
  stock: { groups: 'sectors' },
  etf: { groups: 'kinds' },
  trust: { groups: 'kinds', about: 'What it mostly owns' },
}

export const holdingHelp: Record<EtfHolding, string> = {
  manySectors: 'Companies of all sorts, such as those of the NIFTY 50 or the S&P 500',
  oneSector: 'Companies of one sort, such as only banks',
  gold: 'Gold bars, and no companies',
}

/** What a filter is good for, for the menu to add one, and the terms behind it. */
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
    terms: ['yearsProfitRose', 'netProfit'],
  },
  dividendYield: {
    help: 'The yearly dividend as a part of the price.',
    terms: ['dividendYield'],
  },
  yearlyFee: {
    help: 'The part of your money that the fund takes each year. Lower leaves you more.',
    terms: ['fundFee'],
  },
  companyCount: {
    help: 'How many companies the fund holds. With more of them, each one matters less.',
    terms: ['fundContents'],
  },
  largestWeight: {
    help: 'How much of the fund is in its largest company. Lower depends less on that one.',
    terms: ['fundContents'],
  },
  payoutYield: {
    help: 'What it paid out in the last twelve months, as a part of the price. Your own money can be in it.',
    terms: ['payoutYield', 'trustPayout'],
  },
  earnedYield: {
    help: 'The payout yield, counting only what was earned and not your own money coming back.',
    terms: ['payoutYield', 'ownMoneyBack'],
  },
  ownMoney: {
    help: 'How much of the payouts was your own money coming back. US REITs say it once a year, for the year before.',
    terms: ['ownMoneyBack'],
  },
  today: { help: 'How far the price moved since the last close.', terms: ['previousClose'] },
  month: { help: 'How far the price moved in 30 days.', terms: ['pastMonth'] },
  year: {
    help: 'How far the price moved in 365 days, without dividends or payouts.',
    terms: ['pastYear'],
  },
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
    lowFee: {
      name: 'Low fees',
      looksFor: 'Funds that take 0.1% of your money a year or less.',
      canMiss:
        'A low fee says nothing about what is inside. Compare fees between funds that follow the same thing.',
    },
    widelySpread: {
      name: 'Many companies at once',
      looksFor: 'Funds with 50 companies or more, from many sectors.',
      canMiss:
        'In most of them, a few large companies still count for a lot. If the whole market falls, so do they.',
    },
    gold: {
      name: 'Gold',
      looksFor: 'Funds that hold gold instead of companies.',
      canMiss: 'Gold pays nothing while you own it, and its price can fall for years.',
    },
    risingFunds: {
      name: 'Rising trend',
      looksFor: 'Funds above their long average and close to the high of the year.',
      canMiss:
        'It looks at prices only, not at the fee or the contents. Trends end without a warning.',
    },
    earnedPayouts: {
      name: 'Earned payouts',
      looksFor: 'A yield of 4% or more, without your own money coming back.',
      canMiss:
        'A yield also rises when the price falls, and payouts can be cut. Some InvITs pay a lot because their rights end one day.',
    },
    littleOwnMoney: {
      name: 'Little of your own money',
      looksFor: 'Payouts of which at most a quarter was your own money coming back.',
      canMiss:
        'It says nothing about how much they pay. A larger part isn’t a warning by itself, as the cash often comes from rent.',
    },
    shopping: {
      name: 'Shops and malls',
      looksFor: 'Trusts that earn their rent from shops and shopping malls.',
      canMiss: 'Shops of one kind can struggle together, such as when people buy more online.',
    },
    risingTrusts: {
      name: 'Rising trend',
      looksFor: 'Trusts above their long average and close to the high of the year.',
      canMiss: 'It looks at prices only, not at the payouts. Trends end without a warning.',
    },
  }
