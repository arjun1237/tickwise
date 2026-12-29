// The titles and descriptions of pages, for the browser tab, search engines and link previews.
// `build/link-previews.ts` reads this file outside the app, so it can't import with `@/`.

export interface PageText {
  title: string
  description: string
}

/** Pages with an address of their own. The page of an instrument gets its text from its name. */
export const pageTexts = {
  '/': {
    title: 'Markets',
    description:
      'Indian and US markets at a glance: indices, a heatmap, top gainers and losers, and how sectors have done.',
  },
  '/watchlist': {
    title: 'Watchlist',
    description:
      'Follow stocks, ETFs, REITs and indices, and see what changed since your last visit.',
  },
  '/screener': {
    title: 'Screener',
    description:
      'Filter Indian or US stocks, ETFs and REITs by the figures that matter to you, each explained in plain words.',
  },
  '/compare': {
    title: 'Compare',
    description:
      'Put up to five stocks, ETFs or REITs side by side: past performance and the figures behind it.',
  },
  '/time-machine': {
    title: 'Time Machine',
    description:
      'Go back to a day in the past, make your call on the chart, and see how it would have turned out.',
  },
  '/theses': {
    title: 'Thesis Tracker',
    description:
      'Write down why you own a stock and what has to stay true. Tickwise tells you when it no longer holds.',
  },
  '/alerts': {
    title: 'Alerts',
    description: 'Get told when a stock, an ETF, a REIT or an index reaches the level you chose.',
  },
  '/learn': {
    title: 'Learn',
    description:
      'The basics of stocks, funds, price charts and company figures, in short lessons for beginners.',
  },
  '/glossary': {
    title: 'Glossary',
    description: 'Finance terms and abbreviations in plain words, from P/E to moving averages.',
  },
  '/how-it-works': {
    title: 'How it works',
    description: 'A tour of Tickwise: what each page shows, and how to use it.',
  },
  '/data-and-methods': {
    title: 'Data and methods',
    description: 'Where the figures on Tickwise come from, and how each one is calculated.',
  },
  '/about': {
    title: 'About',
    description:
      'Tickwise brings price charts and company fundamentals together, for Indian and US stocks.',
  },
  '/disclaimer': {
    title: 'Disclaimer',
    description: 'Tickwise shows historical statistics, not investment advice.',
  },
  '/privacy': {
    title: 'Privacy',
    description: 'What Tickwise saves in your browser, and what it does not collect.',
  },
} satisfies Record<string, PageText>

export type PagePath = keyof typeof pageTexts

interface Named {
  type: 'stock' | 'index' | 'etf' | 'trust'
  symbol: string
  name: string
}

const contents: Record<Named['type'], (name: string) => string> = {
  stock: (name) =>
    `Price chart, company figures and buy zones with their past record for ${name}, explained in plain words.`,
  index: (name) => `Price chart of ${name}, what moved it today, and the companies in it.`,
  etf: (name) => `Price chart of ${name}, what is inside it, and what it costs you.`,
  trust: (name) => `Price chart of ${name}, what it owns, and what it pays you.`,
}

export const instrumentText = ({ type, symbol, name }: Named): PageText => ({
  title: `${name} (${symbol})`,
  description: contents[type](name),
})
