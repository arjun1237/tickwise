import type { LessonAnchor } from '@/lib/glossary'

interface Heading {
  id: LessonAnchor
  title: string
}

/** The lessons and their topics, in order. The headings and the list of contents both use it. */
export const lessons: (Heading & { topics: Heading[] })[] = [
  {
    id: 'basics',
    title: 'Shares, prices and markets',
    topics: [
      { id: 'share', title: 'What is a share?' },
      { id: 'company-size', title: 'How big is a company?' },
      { id: 'indices', title: 'What are indices and sectors?' },
    ],
  },
  {
    id: 'candles',
    title: 'Reading a price chart',
    topics: [
      { id: 'candle-parts', title: 'What is a candle made of?' },
      { id: 'candle-shapes', title: 'What does the shape tell you?' },
      { id: 'chart-types', title: 'Candles, line or Heikin-Ashi?' },
      { id: 'timeframes', title: 'What is a timeframe?' },
      { id: 'volume', title: 'What is volume?' },
    ],
  },
  {
    id: 'trends',
    title: 'Trends, support and resistance',
    topics: [
      { id: 'direction', title: 'Which way is it going?' },
      { id: 'support', title: 'What are support and resistance?' },
    ],
  },
  {
    id: 'indicators',
    title: "What indicators can and can't tell you",
    topics: [
      { id: 'moving-averages', title: 'Moving averages: SMA and EMA' },
      { id: 'bollinger', title: 'Bollinger Bands' },
      { id: 'supertrend', title: 'Supertrend' },
      { id: 'vwap', title: 'VWAP' },
      { id: 'rsi', title: 'RSI' },
      { id: 'macd', title: 'MACD' },
      { id: 'atr', title: 'ATR' },
    ],
  },
  {
    id: 'company',
    title: 'Judging a company',
    topics: [
      { id: 'profit', title: 'Does it make money?' },
      { id: 'ratios', title: 'How are the ratios worked out?' },
      { id: 'pe', title: 'Is it expensive?' },
      { id: 'price-counts-on', title: 'What does the price count on?' },
      { id: 'debt', title: 'Is the debt a problem?' },
      { id: 'dividends', title: 'When do you get a dividend?' },
      { id: 'dividend-yield', title: 'Can a dividend yield mislead?' },
    ],
  },
  {
    id: 'ways',
    title: 'Ways to invest: ETFs, gold and property',
    topics: [
      { id: 'etfs', title: 'What is an ETF?' },
      { id: 'fund-fees', title: 'What does a small fee cost?' },
      { id: 'overlap', title: 'Do two funds spread your money more?' },
      { id: 'gold', title: 'What is different about gold?' },
      { id: 'trusts', title: 'What are REITs and InvITs?' },
      { id: 'payout-parts', title: 'Is every payout a gain?' },
    ],
  },
  {
    id: 'signals',
    title: 'Buy zones, and when to sell again',
    topics: [
      { id: 'buy-zone', title: 'What is a buy zone?' },
      { id: 'stop-and-target', title: 'What are a stop-loss and a target?' },
      { id: 'receipt', title: 'How do I read a signal receipt?' },
    ],
  },
  {
    id: 'risk',
    title: "Risk, and why the past doesn't repeat",
    topics: [
      { id: 'losses', title: 'Why do losses weigh more than gains?' },
      { id: 'bad-stretch', title: 'How far can it fall while I own it?' },
      { id: 'fomo', title: 'Why do people buy after a jump?' },
      { id: 'spreading', title: 'Why not depend on one company?' },
      { id: 'past-results', title: 'What does the past tell you?' },
      { id: 'questions', title: 'What should you ask yourself first?' },
    ],
  },
]
