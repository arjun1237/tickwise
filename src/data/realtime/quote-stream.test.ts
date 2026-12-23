import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import type { Quote } from '@/lib/schemas/market-data'

import { createQuoteStream } from './quote-stream'

class FakeSocket extends EventTarget {
  readyState: number = WebSocket.CONNECTING
  sent: unknown[] = []

  open() {
    this.readyState = WebSocket.OPEN
    this.dispatchEvent(new Event('open'))
  }
  send(data: string) {
    this.sent.push(JSON.parse(data))
  }
  receive(quotes: Quote[]) {
    const data = JSON.stringify({ type: 'quotes', quotes })
    this.dispatchEvent(new MessageEvent('message', { data }))
  }
  close() {
    this.readyState = WebSocket.CLOSED
    this.dispatchEvent(new Event('close'))
  }
}

const quote = (symbol: string): Quote => ({
  symbol,
  price: 10,
  previousClose: 9,
  open: 9,
  high: 11,
  low: 8,
  volume: 100,
  time: 1,
})

let sockets: FakeSocket[]
let subscribe: ReturnType<typeof createQuoteStream>

beforeEach(() => {
  vi.useFakeTimers()
  sockets = []
  subscribe = createQuoteStream(() => {
    const socket = new FakeSocket()
    sockets.push(socket)
    return socket as unknown as WebSocket
  })
})
afterEach(() => vi.useRealTimers())

it('shares one connection and asks for each symbol once', () => {
  const first = vi.fn()
  const second = vi.fn()
  subscribe(['NSE:TCS'], first)
  subscribe(['NSE:TCS', 'NSE:ITC'], second)
  sockets[0]!.open()
  expect(sockets).toHaveLength(1)
  expect(sockets[0]!.sent).toEqual([{ type: 'subscribe', symbols: ['NSE:TCS', 'NSE:ITC'] }])

  sockets[0]!.receive([quote('NSE:ITC')])
  expect(first).not.toHaveBeenCalled()
  expect(second).toHaveBeenCalledWith([quote('NSE:ITC')])
})

it('only unsubscribes from symbols nobody else needs, then closes', () => {
  const stopFirst = subscribe(['NSE:TCS'], vi.fn())
  const stopSecond = subscribe(['NSE:TCS', 'NSE:ITC'], vi.fn())
  sockets[0]!.open()
  stopSecond()
  expect(sockets[0]!.sent.at(-1)).toEqual({ type: 'unsubscribe', symbols: ['NSE:ITC'] })
  stopFirst()
  expect(sockets[0]!.readyState).toBe(WebSocket.CLOSED)
  vi.advanceTimersByTime(60_000)
  expect(sockets).toHaveLength(1)
})

it('reconnects with growing pauses and subscribes again', () => {
  subscribe(['NSE:TCS'], vi.fn())
  sockets[0]!.close()
  vi.advanceTimersByTime(1_000)
  expect(sockets).toHaveLength(2)
  sockets[1]!.close()
  vi.advanceTimersByTime(1_000)
  expect(sockets).toHaveLength(2)
  vi.advanceTimersByTime(1_000)
  expect(sockets).toHaveLength(3)

  sockets[2]!.open()
  expect(sockets[2]!.sent).toEqual([{ type: 'subscribe', symbols: ['NSE:TCS'] }])
})
