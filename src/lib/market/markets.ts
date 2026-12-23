import type { Market } from '@/lib/schemas/market-data'

interface MarketConfig {
  name: string
  currency: string
  /** Decides digit grouping: 12,34,567 in India and 1,234,567 in the US. */
  locale: string
  timeZone: string
  /** Short name of the time zone, shown next to times. */
  zoneLabel: string
  /** The exchange that stands for the market in the clock. */
  exchange: string
  /** Regular trading hours in local time. */
  open: string
  close: string
  /** Main indices, most important first. */
  indices: { symbol: string; name: string }[]
}

export const markets: Record<Market, MarketConfig> = {
  IN: {
    name: 'India',
    currency: 'INR',
    locale: 'en-IN',
    timeZone: 'Asia/Kolkata',
    zoneLabel: 'IST',
    exchange: 'NSE',
    open: '09:15',
    // Continuous trading. The closing auction that follows until 15:40 is left out.
    close: '15:30',
    indices: [
      { symbol: 'NSE:NIFTY', name: 'NIFTY 50' },
      { symbol: 'BSE:SENSEX', name: 'SENSEX' },
      { symbol: 'NSE:BANKNIFTY', name: 'NIFTY Bank' },
    ],
  },
  US: {
    name: 'United States',
    currency: 'USD',
    locale: 'en-US',
    timeZone: 'America/New_York',
    // Right all year, unlike EST and EDT
    zoneLabel: 'ET',
    exchange: 'NYSE',
    open: '09:30',
    close: '16:00',
    indices: [
      { symbol: 'SP:SPX', name: 'S&P 500' },
      { symbol: 'NASDAQ:IXIC', name: 'Nasdaq Composite' },
      { symbol: 'DJ:DJI', name: 'Dow Jones' },
    ],
  },
}
