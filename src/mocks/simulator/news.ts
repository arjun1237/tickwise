import type { LessonAnchor } from '@/lib/glossary'
import { sessionOn } from '@/lib/market/sessions'
import type { Market } from '@/lib/schemas/market-data'
import type { NewsStory } from '@/lib/schemas/news'

import { stocks } from '../fixtures'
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

export function companyNewsAt(symbol: string, now: number): NewsStory[] | undefined {
  const stock = stocks.find((item) => item.symbol === symbol)
  return stock && latestStories(symbol, companyTopics(stock), 4, stock.market, [symbol], COUNT, now)
}

/** Mostly about the whole market, with the two newest ones about single companies. */
export function marketNewsAt(market: Market, now: number): NewsStory[] {
  const general = latestStories(market, marketTopics(market), 1, market, [], COUNT - 2, now)
  const companies = stocks
    .filter((stock) => stock.market === market)
    .flatMap(({ symbol }) => companyNewsAt(symbol, now)!.slice(0, 1))
    .sort((a, b) => b.publishedAt - a.publishedAt)
    .slice(0, 2)
  return [...general, ...companies].sort((a, b) => b.publishedAt - a.publishedAt)
}
