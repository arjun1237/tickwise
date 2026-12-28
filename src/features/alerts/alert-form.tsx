import { useId, useState, type ReactNode } from 'react'

import { useLiveCandles } from '@/data/queries/candles'
import { useLiveQuotes } from '@/data/queries/quotes'
import { changeAlertNote, replaceAlert, saveAlert, useAlertsIfAny } from '@/data/storage/alerts'
import {
  createAlert,
  daysWithMove,
  expiresAt,
  hasMovedToday,
  isSameWish,
  lastDayAt,
  type Alert,
  type AlertWish,
} from '@/lib/alerts/alerts'
import { parseWish } from '@/lib/alerts/words'
import { formatRatio, formatShare } from '@/lib/format/numbers'
import { formatCandleTime } from '@/lib/format/times'
import { dayMoves } from '@/lib/market/day-events'
import { typeWords, type CoveredInstrument } from '@/lib/market/instruments'
import { yearRange } from '@/lib/market/ranges'
import { parseSymbol } from '@/lib/market/symbols'
import { UNUSUAL } from '@/lib/market/watching'
import type { Candle, Quote } from '@/lib/schemas/market-data'
import { DialogForm, type CloseModal } from '@/ui-lib/common/form-dialog'
import { Segmented } from '@/ui-lib/common/segmented'
import { Button } from '@/ui-lib/primitives/button'
import { Skeleton } from '@/ui-lib/primitives/skeleton'
import { cn } from '@/ui-lib/utils'

/** An index has a level instead of a price. */
const kindsFor = (measure: 'price' | 'level') =>
  [
    { value: 'price', label: `At a ${measure}` },
    { value: 'move', label: 'On a big move' },
  ] as const

/** Quick choices, as a share of the price now */
const STEPS = [-0.1, -0.05, 0.05, 0.1]
const YEAR = 250

const box =
  'flex h-9 items-center gap-1 rounded-lg border border-input bg-inset px-2.5 focus-within:ring-2 focus-within:ring-ring'
const input =
  'w-full min-w-0 bg-transparent text-base outline-none placeholder:text-muted-foreground sm:text-sm'

const currentTime = () => Date.now()

export const AlertFormSkeleton = () => (
  <div className="grid gap-3 p-4">
    <Skeleton className="h-[2.25rem]" />
    <Skeleton className="h-10" />
    <Skeleton className="h-15" />
    <Skeleton className="h-8" />
    <Skeleton className="h-13" />
    <Skeleton className="h-15" />
    <Skeleton className="h-12" />
    <Skeleton className="h-9" />
  </div>
)

/** Sets an alert, or changes the one given. Says beforehand whether it would ring on an ordinary day. */
export function AlertForm({
  instrument,
  info,
  alert,
  onClose,
  children,
}: {
  instrument: CoveredInstrument
  /** The price and other facts */
  info: ReactNode
  /** The one to edit */
  alert?: Alert
  onClose: CloseModal
  /** Comes before the fields */
  children?: ReactNode
}) {
  const id = useId()
  const { symbol, market, type } = instrument
  const measure = type === 'index' ? 'level' : 'price'
  const quote = useLiveQuotes([symbol])[0]!
  const daily = useLiveCandles(symbol, '1D')
  const usual = dayMoves(daily.slice(-100)).at(-1)?.usual ?? null

  const [kind, setKind] = useState<Alert['kind']>(alert?.kind ?? 'price')
  const [level, setLevel] = useState(alert?.kind === 'price' ? String(alert.level) : '')
  // Starts where a move becomes unusual for this one
  const [limit, setLimit] = useState(() =>
    ((alert?.kind === 'move' ? alert.limit : (usual ?? 0.02) * UNUSUAL) * 100).toFixed(1),
  )
  const [note, setNote] = useState(alert?.note ?? '')
  const [isAgain, setAgain] = useState(false)
  const [openedAt] = useState(currentTime)
  const [state, setState] = useState<'editing' | 'saving' | 'failed'>('editing')

  const text = kind === 'price' ? level : limit
  const value = parseWish(kind, text)
  const isWrong = text.trim() !== '' && value === null
  const wish: AlertWish | null =
    value === null ? null : kind === 'price' ? { kind, level: value } : { kind, limit: value }
  const isSame = !!alert && !!wish && isSameWish(alert, wish)
  /** It no longer waits, so there is a choice whether it should again */
  const isOver = !!alert && (!!alert.reached || expiresAt(alert) < openedAt)
  // A new note alone leaves the alert as it is
  const isStarting = !isSame || (isOver && isAgain)
  const isHere = isStarting && kind === 'price' && value === quote.price
  const isDouble =
    useAlertsIfAny().some(
      (other) => !!wish && other.symbol === symbol && isSameWish(other, wish),
    ) && !isSame
  const range = yearRange(daily)

  const save = async () => {
    if (!wish) return
    const text = note.trim()
    const next = isStarting ? createAlert(wish, quote, instrument, currentTime(), text) : null
    if (isStarting && !next) return
    setState('saving')
    try {
      if (alert && next) await replaceAlert(alert.id, next)
      else if (next) await saveAlert(next)
      else if (alert) await changeAlertNote(alert.id, text)
      onClose(true)
    } catch {
      setState('failed')
    }
  }
  const choose = (price: number) => {
    // Nobody waits for ₹1,358.26
    setLevel(String(price >= 100 ? Math.round(price) : Number(price.toFixed(2))))
  }
  return (
    <DialogForm
      // A price is quickly chosen again, a note isn't
      hasChanges={note.trim() !== (alert?.note ?? '') || (!!alert && isStarting)}
      onSubmit={() => void save()}
      onClose={onClose}
      actions={
        <>
          <Button
            type="submit"
            size="lg"
            disabled={value === null || isHere}
            loading={state === 'saving'}
          >
            {alert ? 'Save alert' : 'Set alert'}
          </Button>
          {state === 'failed' && (
            <p role="alert" className="order-last basis-full text-destructive">
              Couldn&apos;t save. Your browser may be blocking storage.
            </p>
          )}
        </>
      }
    >
      <div className="grid grid-cols-1 justify-items-start gap-3">
        <div>
          <p className="font-mono text-xs text-muted-foreground">{symbol}</p>
          {info}
        </div>
        {children}
        <Segmented
          label="Tell me"
          tone="neutral"
          options={kindsFor(measure)}
          value={kind}
          onChange={setKind}
        />
        <div className="grid w-full gap-1">
          <label htmlFor={`${id}-value`} className="text-xs text-secondary-foreground">
            {kind === 'price'
              ? `When the ${measure} reaches`
              : 'When it is this far above or below the previous close'}
          </label>
          <span className={cn(box, (isWrong || isHere) && 'border-destructive')}>
            {kind === 'price' && type !== 'index' && (
              <span aria-hidden className="text-muted-foreground">
                {market === 'IN' ? '₹' : '$'}
              </span>
            )}
            <input
              id={`${id}-value`}
              inputMode="decimal"
              autoComplete="off"
              aria-invalid={isWrong || isHere}
              aria-describedby={`${id}-says`}
              value={text}
              onChange={({ target }) => {
                if (kind === 'price') setLevel(target.value)
                else setLimit(target.value)
              }}
              className={cn(input, 'font-mono')}
            />
            {kind === 'move' && (
              <span aria-hidden className="text-muted-foreground">
                %
              </span>
            )}
          </span>
        </div>
        {kind === 'price' && (
          <div role="group" aria-label="Quick choices" className="flex flex-wrap gap-1.5">
            {STEPS.map((step) => (
              <Button
                key={step}
                type="button"
                variant="outline"
                size="sm"
                onClick={() => choose(quote.price * (1 + step))}
              >
                {step > 0 ? '+' : '−'}
                {Math.abs(step * 100)}%
              </Button>
            ))}
            {range && (
              <>
                <Button type="button" variant="outline" size="sm" onClick={() => choose(range.low)}>
                  52-week low
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => choose(range.high)}
                >
                  52-week high
                </Button>
              </>
            )}
          </div>
        )}
        <p
          id={`${id}-says`}
          role={isWrong || isHere ? 'alert' : undefined}
          className={cn(
            'min-h-12 text-xs',
            isWrong || isHere ? 'text-destructive' : 'text-secondary-foreground',
          )}
        >
          {isWrong
            ? kind === 'price'
              ? `Enter a ${measure} above 0.`
              : 'Enter a percentage from 0.1 to 100, with one decimal at most.'
            : isHere
              ? `The ${measure} is there now. Choose another one.`
              : value === null
                ? `Choose a ${measure} that would make you look at the ${typeWords[type].noun} again.`
                : kind === 'price'
                  ? value === quote.price
                    ? `The ${measure} is there now.`
                    : describeLevel(value, quote, usual, daily, measure)
                  : describeLimit(value, quote, daily)}
        </p>
        {isDouble && (
          <p role="status" className="text-xs text-warning">
            You already have this alert. Saving replaces it, with its note.
          </p>
        )}
        {isOver && isSame && (
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={isAgain}
              onChange={({ target }) => setAgain(target.checked)}
              className="size-4 accent-primary"
            />
            Wait for this again
          </label>
        )}
        {alert && wish && isStarting && !isHere && (
          <p role="status" className="text-xs text-secondary-foreground">
            It starts waiting again when you save. Only {measure}s from then on count.
          </p>
        )}
        <div className="grid w-full gap-1">
          <label htmlFor={`${id}-note`} className="text-xs text-secondary-foreground">
            Note to yourself (optional)
          </label>
          <span className={box}>
            <input
              id={`${id}-note`}
              value={note}
              maxLength={120}
              autoComplete="off"
              placeholder="What will you check then?"
              onChange={({ target }) => setNote(target.value)}
              className={input}
            />
          </span>
        </div>
        <p className="text-xs text-muted-foreground">
          Tickwise checks {measure}s only while it is open. When you come back, it goes through what
          you missed. It can&apos;t send emails or messages to your phone.
        </p>
      </div>
    </DialogForm>
  )
}

/** How far a level is, measured in what the stock usually moves. */
function describeLevel(
  level: number,
  quote: Quote,
  usual: number | null,
  daily: Candle[],
  measure: 'price' | 'level',
) {
  const { market } = parseSymbol(quote.symbol)
  const distance = Math.abs(level / quote.price - 1)
  const parts = [
    `That is ${formatShare(distance)} ${level > quote.price ? 'above' : 'below'} the ${measure} now.`,
  ]
  if (usual) {
    parts.push(
      distance < usual
        ? `The ${measure} often moves this far in a day, so the alert can ring without anything special going on.`
        : `The ${measure} usually moves ${formatShare(usual)} in a day, so this is ${formatRatio(distance / usual)} times that.`,
    )
  }
  const last = lastDayAt(level, daily)
  parts.push(
    last === null
      ? 'It hasn’t been there in the last few years.'
      : `It was last there on ${formatCandleTime(last, '1D', market)}.`,
  )
  return parts.join(' ')
}

function describeLimit(limit: number, quote: Quote, daily: Candle[]) {
  // One more, as the first day has nothing to be measured from
  const past = daily.slice(-YEAR - 2, -1)
  const days = daysWithMove(limit, past)
  const total = past.length - 1
  const often =
    days === 0
      ? `None of the last ${total} trading days had such a move.`
      : `${days} of the last ${total} trading days had such a move at some point.`
  return hasMovedToday(limit, quote)
    ? `${often} Today is one too, so the alert starts with the next trading day.`
    : often
}
