import { delay, HttpResponse } from 'msw'
import { http } from 'msw/http'
import { ws } from 'msw/ws'
import { z } from 'zod'

import { endpoints, streamUrl } from '@/data/api/endpoints'
import {
  instrumentTypeSchema,
  marketSchema,
  streamRequestSchema,
  timeframeSchema,
  type StreamMessage,
} from '@/lib/schemas/market-data'

import { simulatedNow } from './clock'
import {
  etfs,
  findInstrument,
  instruments,
  listInstruments,
  stocks,
  trusts,
  type SimulatedInstrument,
} from './fixtures'
import { getSimulation, type Endpoint } from './settings'
import { dividendsAt, fundamentalsAt, ratiosAt } from './simulator/fundamentals'
import { marketNewsAt, newsAboutAt } from './simulator/news'
import {
  candlesUntil,
  etfFactsAt,
  etfProfileAt,
  indexCompaniesAt,
  marketDayAt,
  marketYearAt,
  quoteAt,
} from './simulator/prices'
import { trustFactsAt, trustProfileAt } from './simulator/trusts'

const quote = (stock: SimulatedInstrument) => quoteAt(stock, simulatedNow(stock.market))

const problem = (status: number, message: string) => HttpResponse.json({ message }, { status })

/** Waits as long as the settings ask for, then returns an error if this request should fail. */
async function simulateNetwork(endpoint: Endpoint) {
  const { delay: range, failureRate, only } = getSimulation()
  if (only && only !== endpoint) return
  const [shortest, longest] = range
  await delay(shortest + Math.random() * Math.max(0, longest - shortest))
  if (Math.random() < failureRate) return problem(503, 'Simulated failure')
}

const candleParams = z.object({
  timeframe: timeframeSchema,
  limit: z.coerce.number().int().min(1).max(5000),
})

// Quotes go out every second, each stock in its own second, so they don't all move at once
const TICK = 1000
const SPREAD = 5

const stream = ws.link(streamUrl())

export const handlers = [
  // Every type, or only the ones asked for
  http.get(endpoints.instruments, async ({ request }) => {
    const failure = await simulateNetwork('instruments')
    if (failure) return failure
    const search = new URL(request.url).searchParams
    const market = marketSchema.safeParse(search.get('market'))
    if (!market.success) return problem(400, 'Unknown market')
    const types = z.array(instrumentTypeSchema).safeParse(search.getAll('type'))
    if (!types.success) return problem(400, 'Unknown type')
    return HttpResponse.json(listInstruments(market.data, types.data))
  }),

  http.get(endpoints.quotes, async ({ request }) => {
    const failure = await simulateNetwork('quotes')
    if (failure) return failure
    const symbols = new URL(request.url).searchParams.getAll('symbol')
    const found = symbols.map(findInstrument).filter((stock) => stock !== undefined)
    if (found.length !== symbols.length) return problem(404, 'Unknown symbol')
    return HttpResponse.json(found.map(quote))
  }),

  http.get(endpoints.candles, async ({ request }) => {
    const failure = await simulateNetwork('candles')
    if (failure) return failure
    const search = new URL(request.url).searchParams
    const stock = findInstrument(search.get('symbol') ?? '')
    if (!stock) return problem(404, 'Unknown symbol')
    const params = candleParams.safeParse(Object.fromEntries(search))
    if (!params.success) return problem(400, 'Unknown timeframe or limit')
    const { timeframe, limit } = params.data
    return HttpResponse.json(candlesUntil(stock, timeframe, limit, simulatedNow(stock.market)))
  }),

  http.get(endpoints.fundamentals, async ({ request }) => {
    const failure = await simulateNetwork('fundamentals')
    if (failure) return failure
    const symbol = new URL(request.url).searchParams.get('symbol') ?? ''
    const stock = findInstrument(symbol)
    const fundamentals = stock && fundamentalsAt(symbol, simulatedNow(stock.market))
    if (!fundamentals) return problem(404, 'No fundamentals for this symbol')
    return HttpResponse.json(fundamentals)
  }),

  http.get(endpoints.dividends, async ({ request }) => {
    const failure = await simulateNetwork('dividends')
    if (failure) return failure
    const symbol = new URL(request.url).searchParams.get('symbol') ?? ''
    const stock = findInstrument(symbol)
    const dividends = stock && dividendsAt(symbol, simulatedNow(stock.market))
    if (!dividends) return problem(404, 'No dividends for this symbol')
    return HttpResponse.json(dividends)
  }),

  http.get(endpoints.ratios, async ({ request }) => {
    const failure = await simulateNetwork('ratios')
    if (failure) return failure
    const market = marketSchema.safeParse(new URL(request.url).searchParams.get('market'))
    if (!market.success) return problem(400, 'Unknown market')
    return HttpResponse.json(ratiosAt(market.data, simulatedNow(market.data)))
  }),

  // For one instrument, or for a whole market
  http.get(endpoints.news, async ({ request }) => {
    const failure = await simulateNetwork('news')
    if (failure) return failure
    const search = new URL(request.url).searchParams
    const symbol = search.get('symbol')
    if (symbol !== null) {
      const instrument = findInstrument(symbol)
      const stories = instrument && newsAboutAt(symbol, simulatedNow(instrument.market))
      return stories ? HttpResponse.json(stories) : problem(404, 'No news for this symbol')
    }
    const market = marketSchema.safeParse(search.get('market'))
    if (!market.success) return problem(400, 'Unknown market')
    return HttpResponse.json(marketNewsAt(market.data, simulatedNow(market.data)))
  }),

  http.get(endpoints.day, async ({ request }) => {
    const failure = await simulateNetwork('day')
    if (failure) return failure
    const market = marketSchema.safeParse(new URL(request.url).searchParams.get('market'))
    if (!market.success) return problem(400, 'Unknown market')
    const members = stocks.filter((stock) => stock.market === market.data)
    return HttpResponse.json(marketDayAt(members, market.data, simulatedNow(market.data)))
  }),

  // Stocks, unless another type is asked for
  http.get(endpoints.year, async ({ request }) => {
    const failure = await simulateNetwork('year')
    if (failure) return failure
    const search = new URL(request.url).searchParams
    const market = marketSchema.safeParse(search.get('market'))
    if (!market.success) return problem(400, 'Unknown market')
    const type = z.enum(['stock', 'etf', 'trust']).safeParse(search.get('type') ?? 'stock')
    if (!type.success) return problem(400, 'Unknown type')
    const members = { stock: stocks, etf: etfs, trust: trusts }[type.data].filter(
      (instrument) => instrument.market === market.data,
    )
    return HttpResponse.json(await marketYearAt(members, market.data, simulatedNow(market.data)))
  }),

  http.get(endpoints.indexCompanies, async ({ request }) => {
    const failure = await simulateNetwork('indexCompanies')
    if (failure) return failure
    const index = findInstrument(new URL(request.url).searchParams.get('symbol') ?? '')
    const companies = index && indexCompaniesAt(index, simulatedNow(index.market))
    if (!companies) return problem(404, 'Not an index')
    return HttpResponse.json(companies)
  }),

  http.get(endpoints.etf, async ({ request }) => {
    const failure = await simulateNetwork('etf')
    if (failure) return failure
    const etf = findInstrument(new URL(request.url).searchParams.get('symbol') ?? '')
    const profile = etf && etfProfileAt(etf, simulatedNow(etf.market))
    if (!profile) return problem(404, 'Not an ETF')
    return HttpResponse.json(profile)
  }),

  http.get(endpoints.etfs, async ({ request }) => {
    const failure = await simulateNetwork('etfs')
    if (failure) return failure
    const market = marketSchema.safeParse(new URL(request.url).searchParams.get('market'))
    if (!market.success) return problem(400, 'Unknown market')
    const now = simulatedNow(market.data)
    const members = etfs.filter((etf) => etf.market === market.data)
    return HttpResponse.json(members.map((etf) => etfFactsAt(etf, now)))
  }),

  http.get(endpoints.trust, async ({ request }) => {
    const failure = await simulateNetwork('trust')
    if (failure) return failure
    const trust = findInstrument(new URL(request.url).searchParams.get('symbol') ?? '')
    const profile = trust && trustProfileAt(trust, simulatedNow(trust.market))
    if (!profile) return problem(404, 'Not a REIT or an InvIT')
    return HttpResponse.json(profile)
  }),

  http.get(endpoints.trusts, async ({ request }) => {
    const failure = await simulateNetwork('trusts')
    if (failure) return failure
    const market = marketSchema.safeParse(new URL(request.url).searchParams.get('market'))
    if (!market.success) return problem(400, 'Unknown market')
    const now = simulatedNow(market.data)
    const members = trusts.filter((trust) => trust.market === market.data)
    return HttpResponse.json(members.map((trust) => trustFactsAt(trust, now)))
  }),

  stream.addEventListener('connection', ({ client }) => {
    /** Subscribed stocks, with the time of the last quote sent for each. */
    const lastSent = new Map<SimulatedInstrument, number>()
    let turn = 0

    const send = (due: SimulatedInstrument[]) => {
      const quotes = due.map(quote).filter((next, i) => next.time !== lastSent.get(due[i]!))
      if (quotes.length === 0) return
      quotes.forEach((next) => lastSent.set(findInstrument(next.symbol)!, next.time))
      client.send(JSON.stringify({ type: 'quotes', quotes } satisfies StreamMessage))
    }

    client.addEventListener('message', ({ data }) => {
      if (typeof data !== 'string') return
      const { type, symbols } = streamRequestSchema.parse(JSON.parse(data))
      const requested = symbols.map(findInstrument).filter((stock) => stock !== undefined)
      if (type === 'subscribe') send(requested)
      else requested.forEach((stock) => lastSent.delete(stock))
    })

    const timer = setInterval(() => {
      turn = (turn + 1) % SPREAD
      send([...lastSent.keys()].filter((stock) => instruments.indexOf(stock) % SPREAD === turn))
    }, TICK)
    client.addEventListener('close', () => clearInterval(timer))
  }),
]
