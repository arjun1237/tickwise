import { streamUrl } from '@/data/api/endpoints'
import { streamMessageSchema, type Quote, type StreamRequest } from '@/lib/schemas/market-data'

type Listener = (quotes: Quote[]) => void

const RETRY_FIRST = 1_000
const RETRY_LONGEST = 30_000

/**
 * One shared connection for live quotes. It opens for the first subscriber, closes after the
 * last one leaves, and reconnects by itself.
 */
export function createQuoteStream(connect: () => WebSocket) {
  const subscriptions = new Set<{ symbols: Set<string>; listener: Listener }>()
  let socket: WebSocket | undefined
  let retryTimer: ReturnType<typeof setTimeout> | undefined
  let retryDelay = RETRY_FIRST

  const isWanted = (symbol: string) => [...subscriptions].some(({ symbols }) => symbols.has(symbol))

  const send = (type: StreamRequest['type'], symbols: string[]) => {
    // Before the connection opens there is nothing to send: `open` subscribes to everything
    if (symbols.length === 0 || socket?.readyState !== WebSocket.OPEN) return
    socket.send(JSON.stringify({ type, symbols } satisfies StreamRequest))
  }

  const open = () => {
    retryTimer = undefined
    const opened = connect()
    socket = opened

    opened.addEventListener('open', () => {
      if (socket !== opened) return
      retryDelay = RETRY_FIRST
      send('subscribe', [...new Set([...subscriptions].flatMap(({ symbols }) => [...symbols]))])
    })
    opened.addEventListener('message', ({ data }) => {
      if (socket !== opened) return
      const { quotes } = streamMessageSchema.parse(JSON.parse(String(data)))
      for (const { symbols, listener } of subscriptions) {
        const wanted = quotes.filter(({ symbol }) => symbols.has(symbol))
        if (wanted.length > 0) listener(wanted)
      }
    })
    opened.addEventListener('close', () => {
      if (socket !== opened) return
      socket = undefined
      retryTimer = setTimeout(open, retryDelay)
      retryDelay = Math.min(retryDelay * 2, RETRY_LONGEST)
    })
  }

  const close = () => {
    clearTimeout(retryTimer)
    retryTimer = undefined
    retryDelay = RETRY_FIRST
    const closing = socket
    socket = undefined
    closing?.close()
  }

  /** Calls `listener` with new quotes for these symbols. Returns a function that stops it. */
  return function subscribe(symbols: string[], listener: Listener) {
    const added = symbols.filter((symbol) => !isWanted(symbol))
    const subscription = { symbols: new Set(symbols), listener }
    subscriptions.add(subscription)
    if (socket) send('subscribe', added)
    else if (retryTimer === undefined) open()

    return () => {
      if (!subscriptions.delete(subscription)) return
      if (subscriptions.size === 0) close()
      else
        send(
          'unsubscribe',
          [...subscription.symbols].filter((symbol) => !isWanted(symbol)),
        )
    }
  }
}

export const subscribeToQuotes = createQuoteStream(() => new WebSocket(streamUrl()))
