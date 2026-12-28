import type { LessonAnchor } from '@/lib/glossary'
import { sessionOn } from '@/lib/market/sessions'
import { parseSymbol } from '@/lib/market/symbols'
import type { Market } from '@/lib/schemas/market-data'
import type { NewsStory } from '@/lib/schemas/news'

import { findInstrument, followedIndex, stocks, type SimulatedInstrument } from '../fixtures'
import { indexCompaniesAt } from './prices'
import { seededRandom } from './random'

// Sample stories about real companies must not claim that anything happened. Each headline is
// about a topic that the Learn page really explains, and links there, so no link leads nowhere.

type Company = (typeof stocks)[number]

interface Topic {
  title: string
  lesson: LessonAnchor
}

const SOURCE = 'Tickwise Learn'
const DAY = 86_400_000
const HOUR = 3_600_000
/** Any fixed day. Stories are numbered from here, so they never change later. */
const START = Date.parse('2026-01-01')

const marketTopics = (market: Market): Topic[] => [
  {
    title: `What ${market === 'IN' ? 'the NIFTY 50 and the SENSEX' : 'the S&P 500 and the Dow Jones'} tell you, and what they leave out`,
    lesson: 'indices',
  },
  { title: 'How to tell a trend from a few good days', lesson: 'direction' },
  { title: 'Why a stock that halves has to double to recover', lesson: 'losses' },
  { title: 'What the trading volume adds to a price move', lesson: 'volume' },
  { title: 'Why owning several kinds of companies lowers the risk', lesson: 'spreading' },
  { title: 'Buying because everyone does: how to notice it in time', lesson: 'fomo' },
  { title: 'Support and resistance, explained with a drawing', lesson: 'support' },
  { title: 'What past results can and can’t tell you', lesson: 'past-results' },
  { title: 'Buying a whole index at once: how an ETF works', lesson: 'etfs' },
]

const companyTopics = ({ name, sector }: Company): Topic[] => [
  { title: `${name}: how to read its P/E ratio`, lesson: 'pe' },
  { title: `From revenue to profit: the figures to look for at ${name}`, lesson: 'profit' },
  { title: `What makes ${name} a large or a small company?`, lesson: 'company-size' },
  { title: `Dividends and ex-dates, for shareholders of ${name}`, lesson: 'dividends' },
  sector === 'Financials'
    ? { title: `Why debt says little about ${name} and other financials`, lesson: 'debt' }
    : { title: `How to judge the debt of a company like ${name}`, lesson: 'debt' },
  { title: `Reading the price chart of ${name}: the parts of a candle`, lesson: 'candle-parts' },
]

const indexTopics = (name: string): Topic[] => [
  { title: `Why a few large companies can move the ${name} on their own`, lesson: 'indices' },
  { title: `${name}: how to tell a trend from a few good days`, lesson: 'direction' },
  { title: `Why the ${name} has to rise by 25% to make up for a fall of 20%`, lesson: 'losses' },
  {
    title: `${name}: what owning many companies can and can’t protect you from`,
    lesson: 'spreading',
  },
  { title: `What the past of the ${name} can and can’t tell you`, lesson: 'past-results' },
]

const goldTopics: Topic[] = [
  { title: 'Gold: how to tell a trend from a few good days', lesson: 'direction' },
  { title: 'Gold after a jump: how to notice that you only fear missing out', lesson: 'fomo' },
  { title: 'Why gold has to double to recover if its price halves', lesson: 'losses' },
  { title: 'What the past price of gold can and can’t tell you', lesson: 'past-results' },
  { title: 'Gold pays no dividend and no rent: what its owners count on', lesson: 'gold' },
]

/** Other lessons than those about an index or gold, as a page has both. */
const fundTopics = (ticker: string): Topic[] => [
  {
    title: `What the yearly fee of ${ticker} does to your money over 20 years`,
    lesson: 'fund-fees',
  },
  { title: `${ticker} and a second fund: how to tell whether they overlap`, lesson: 'overlap' },
  { title: `What the trading volume of ${ticker} adds to a price move`, lesson: 'volume' },
  {
    title: `Reading the chart of ${ticker}: what the shape of a candle says`,
    lesson: 'candle-shapes',
  },
  { title: `Support and resistance on the chart of ${ticker}`, lesson: 'support' },
  {
    title: `${ticker} by the minute or by the week: what a timeframe changes`,
    lesson: 'timeframes',
  },
]

const trustTopics = (name: string): Topic[] => [
  { title: `Is every payout of ${name} a gain?`, lesson: 'payout-parts' },
  { title: `Where the payouts of a trust like ${name} come from`, lesson: 'trusts' },
  { title: `${name}: why the ex-date decides who gets a payout`, lesson: 'dividends' },
  { title: `Why a high yield at ${name} isn’t always good news`, lesson: 'dividend-yield' },
  { title: `${name}: how to tell a trend from a few good days`, lesson: 'direction' },
  { title: `What the trading volume of ${name} adds to a price move`, lesson: 'volume' },
  { title: `How much ${name} has to rise to make up for a fall`, lesson: 'losses' },
  { title: `Support and resistance on the chart of ${name}`, lesson: 'support' },
]

/** The latest stories, newest first: one in every `days` days, at any time from early to late. */
function latestStories(
  seed: string,
  topics: Topic[],
  days: number,
  market: Market,
  symbols: string[],
  count: number,
  now: number,
): NewsStory[] {
  const offset = Math.floor(seededRandom(seed).uniform() * topics.length)
  const stories: NewsStory[] = []
  // From one period ahead, as local dates can be a day on
  for (let period = Math.floor((now - START) / DAY / days) + 1; period >= 0; period--) {
    if (stories.length === count) break
    const random = seededRandom(`${seed}|${period}`)
    const day = START + (period * days + Math.floor(random.uniform() * days)) * DAY
    const { open } = sessionOn(new Date(day).toISOString().slice(0, 10), market)
    const minutes = Math.round((-3 + random.uniform() * 14) * 60)
    const publishedAt = open + minutes * (HOUR / 60)
    if (publishedAt > now) continue
    const { title, lesson } = topics[(period + offset) % topics.length]!
    stories.push({
      id: `${seed}-${period}`,
      title,
      source: SOURCE,
      url: new URL(`/learn#${lesson}`, location.origin).href,
      publishedAt,
      symbols,
      isSample: true,
    })
  }
  return stories
}

const COUNT = 5

const newestFirst = (stories: NewsStory[]) => stories.sort((a, b) => b.publishedAt - a.publishedAt)

const companyNewsAt = (stock: Company, now: number) =>
  latestStories(stock.symbol, companyTopics(stock), 4, stock.market, [stock.symbol], COUNT, now)

/** The latest story of each company, and of those the two newest. */
const newestOfCompanies = (companies: Company[], now: number) =>
  newestFirst(companies.flatMap((stock) => companyNewsAt(stock, now).slice(0, 1))).slice(0, 2)

/** Companies of an index whose stories count as news about it */
const LARGEST = 5

/** About an index itself, and the two newest about its largest companies. */
function indexNewsAt(index: SimulatedInstrument, own: number, now: number): NewsStory[] {
  const { symbol, name, market } = index
  // An index that only the simulator knows has no page to link to
  const symbols = findInstrument(symbol) ? [symbol] : []
  const largest = indexCompaniesAt(index, now)!.companies.slice(0, LARGEST)
  return [
    ...latestStories(symbol, indexTopics(name), 2, market, symbols, own, now),
    ...newestOfCompanies(
      largest.map((company) => stocks.find((stock) => stock.symbol === company.symbol)!),
      now,
    ),
  ]
}

/** Two about the fund itself, the others about its index with the companies in it, or gold. */
function etfNewsAt(etf: SimulatedInstrument, now: number): NewsStory[] {
  const { symbol, market } = etf
  const { ticker } = parseSymbol(symbol)
  const index = followedIndex(etf)
  return [
    ...latestStories(symbol, fundTopics(ticker), 4, market, [symbol], 2, now),
    ...(index
      ? indexNewsAt(index, COUNT - 4, now)
      : latestStories(`gold-${market}`, goldTopics, 2, market, [], COUNT - 2, now)),
  ]
}

/** The latest stories about an instrument, or undefined for anything else. */
export function newsAboutAt(symbol: string, now: number): NewsStory[] | undefined {
  const instrument = findInstrument(symbol)
  switch (instrument?.type) {
    case 'stock':
      return companyNewsAt(instrument, now)
    case 'trust': {
      const { name, market } = instrument
      return latestStories(symbol, trustTopics(name), 4, market, [symbol], COUNT, now)
    }
    case 'index':
      return newestFirst(indexNewsAt(instrument, COUNT - 2, now))
    case 'etf':
      return newestFirst(etfNewsAt(instrument, now))
  }
}

/** Mostly about the whole market, with the two newest ones about single companies. */
export function marketNewsAt(market: Market, now: number): NewsStory[] {
  const general = latestStories(market, marketTopics(market), 1, market, [], COUNT - 2, now)
  const members = stocks.filter((stock) => stock.market === market)
  return newestFirst([...general, ...newestOfCompanies(members, now)])
}
