/** Every address the app talks to. The simulator answers the same ones. */
export const endpoints = {
  stocks: '/api/stocks',
  quotes: '/api/quotes',
  candles: '/api/candles',
  fundamentals: '/api/fundamentals',
  dividends: '/api/dividends',
  ratios: '/api/ratios',
  news: '/api/news',
  day: '/api/day',
  year: '/api/year',
} as const

export function streamUrl() {
  const { protocol, host } = window.location
  return `${protocol === 'https:' ? 'wss:' : 'ws:'}//${host}/api/stream`
}
