import { useSuspenseQuery } from '@tanstack/react-query'
import { PlusIcon, XIcon } from 'lucide-react'
import { useId, useState, type ReactNode } from 'react'

import { useLiveQuotes } from '@/data/queries/quotes'
import { thesisFactsQuery } from '@/data/queries/thesis'
import { saveThesis } from '@/data/storage/theses'
import { formatRoundMoney } from '@/lib/format/numbers'
import { explain } from '@/lib/glossary'
import { trustNoun } from '@/lib/market/instruments'
import type { Market } from '@/lib/schemas/market-data'
import {
  conditionKinds,
  conditionRules,
  judge,
  pastRecord,
  preview,
  type ConditionKind,
  type Facts,
} from '@/lib/thesis/conditions'
import {
  ideas,
  offeredIdeas,
  offeredKinds,
  suggestLimit,
  type IdeaId,
} from '@/lib/thesis/suggestions'
import { editThesis, startThesis, type Thesis, type ThesisInstrument } from '@/lib/thesis/thesis'
import { describeValue, limitToText, parseLimit } from '@/lib/thesis/words'
import { usePreferences } from '@/stores/preferences'
import { DialogForm, type CloseModal } from '@/ui-lib/common/form-dialog'
import { HelpTip } from '@/ui-lib/common/help-tip'
import { Segmented } from '@/ui-lib/common/segmented'
import { Button } from '@/ui-lib/primitives/button'
import { Skeleton } from '@/ui-lib/primitives/skeleton'
import { cn } from '@/ui-lib/utils'

import { conditionWords, firstExample, ideaWords } from './wording'

const LONGEST = 500
const views = [
  { value: 'own', label: 'I own it' },
  { value: 'want', label: 'I want it' },
] as const

interface Row {
  kind: ConditionKind
  /** The limit as typed */
  text: string
}

export function ThesisFormSkeleton() {
  return (
    <div className="min-h-0 p-4">
      <Skeleton className="h-[30rem] max-h-[60dvh]" />
    </div>
  )
}

/** Writes a thesis on a stock, an ETF or a trust, or changes the one there is. */
export function ThesisForm({
  instrument,
  info,
  thesis,
  onClose,
}: {
  instrument: ThesisInstrument
  /** The price and other facts */
  info: ReactNode
  thesis: Thesis | undefined
  onClose: CloseModal
}) {
  const { symbol, market } = instrument
  const reasonId = useId()
  const { data: facts } = useSuspenseQuery(thesisFactsQuery(instrument))
  const { price } = useLiveQuotes([symbol])[0]!
  // The highest close counts from here for a new thesis
  const [startedAt] = useState(() => thesis?.startedAt ?? Date.now())
  const [view, setView] = useState(thesis?.view ?? 'own')
  const [reason, setReason] = useState(thesis?.reason ?? '')
  const [rows, setRows] = useState<Row[]>(
    () =>
      thesis?.conditions.map(({ kind, limit }) => ({ kind, text: limitToText(kind, limit) })) ?? [],
  )
  const [example, setExample] = useState<IdeaId | null>(null)
  const [state, setState] = useState<'editing' | 'saving' | 'failed'>('editing')

  // A condition that is removed and added again doesn't count as a change
  const entered = JSON.stringify([view, reason.trim(), rows])
  const [enteredAtFirst] = useState(entered)

  const offered = offeredKinds(facts)
  const broken = (thesis?.conditions ?? [])
    .filter((condition) => judge(condition, facts, startedAt).status === 'broken')
    .map(({ kind }) => kind)
  const limits = rows.map(({ kind, text }) => limitOf(kind, text))
  const isReady = rows.length > 0 && limits.every((limit) => limit !== null)

  const add = (kinds: readonly ConditionKind[]) => {
    const added = kinds
      .filter((kind) => offered.includes(kind) && !rows.some((row) => row.kind === kind))
      .map((kind) => ({ kind, text: limitToText(kind, suggestLimit(kind, facts)) }))
    setRows(
      [...rows, ...added].sort(
        (a, b) => conditionKinds.indexOf(a.kind) - conditionKinds.indexOf(b.kind),
      ),
    )
  }

  const save = async () => {
    const conditions = rows.flatMap(({ kind }, i) => {
      const limit = limits[i]
      return limit == null ? [] : [{ kind, limit }]
    })
    const draft = { view, reason: reason.trim(), conditions }
    setState('saving')
    try {
      await saveThesis(
        thesis ? editThesis(thesis, draft, broken) : startThesis(instrument, draft, price),
      )
      onClose(true)
    } catch {
      setState('failed')
    }
  }

  return (
    <DialogForm
      hasChanges={entered !== enteredAtFirst}
      onSubmit={() => {
        if (isReady) void save()
      }}
      onClose={onClose}
      actions={
        <>
          <Button type="submit" size="lg" disabled={!isReady} loading={state === 'saving'}>
            Save thesis
          </Button>
          {state === 'failed' && (
            <p role="alert" className="order-last basis-full text-destructive">
              Couldn&apos;t save. Your browser may be blocking storage.
            </p>
          )}
        </>
      }
    >
      <div className="grid grid-cols-1 gap-6">
        <div>
          <p className="font-mono text-xs text-muted-foreground">{symbol}</p>
          {info}
        </div>
        <Segmented
          label="Do you own it?"
          options={views}
          value={view}
          onChange={setView}
          tone="neutral"
          className="justify-self-start"
        />

        <div className="grid gap-2">
          <label htmlFor={reasonId} className="font-semibold">
            1. Why do you {view === 'own' ? 'own' : 'want'} it?
          </label>
          <textarea
            id={reasonId}
            rows={3}
            maxLength={LONGEST}
            value={reason}
            onChange={({ target }) => setReason(target.value)}
            placeholder={`In your own words, such as: ${example ? ideaWords[example].example : firstExample[instrument.type]}`}
            className="w-full rounded-lg border border-input bg-inset px-3 py-2 text-base outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring sm:text-sm"
          />
        </div>

        <div className="grid gap-3">
          <h3 className="font-semibold">2. What has to stay true for that?</h3>
          {instrument.type === 'etf' && (
            <p className="text-xs text-secondary-foreground">
              A fund has no sales or profit of its own, so its conditions are about the price.
            </p>
          )}
          {instrument.type === 'trust' && (
            <p className="text-xs text-secondary-foreground">
              The profit of {trustNoun(instrument) === 'REIT' ? 'a REIT' : 'an InvIT'} says little
              about what it can pay, so its conditions are about the payouts and the price.
            </p>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-xs text-muted-foreground">Start from a common reason:</p>
            {offeredIdeas(offered).map((id) => (
              <Button
                key={id}
                variant="outline"
                size="sm"
                type="button"
                onClick={() => {
                  setExample(id)
                  add(ideas[id])
                }}
              >
                {ideaWords[id].name}
              </Button>
            ))}
          </div>
          {rows.length === 0 ? (
            <p className="rounded-lg border border-dashed px-4 py-6 text-center text-secondary-foreground">
              Choose a common reason above, or add conditions one by one below. Tickwise then checks
              them for you.
            </p>
          ) : (
            <ul className="divide-y rounded-lg border">
              {rows.map(({ kind, text }) => (
                <ConditionField
                  key={kind}
                  {...{ kind, text, facts, startedAt, market }}
                  isBroken={broken.includes(kind)}
                  isChanged={
                    limitOf(kind, text) !==
                    thesis?.conditions.find((condition) => condition.kind === kind)?.limit
                  }
                  onChange={(next) =>
                    setRows(rows.map((row) => (row.kind === kind ? { kind, text: next } : row)))
                  }
                  onRemove={() => setRows(rows.filter((row) => row.kind !== kind))}
                />
              ))}
            </ul>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-xs text-muted-foreground">Add one:</p>
            {offered
              .filter((kind) => !rows.some((row) => row.kind === kind))
              .map((kind) => (
                <Button
                  key={kind}
                  variant="ghost"
                  size="sm"
                  type="button"
                  onClick={() => add([kind])}
                >
                  <PlusIcon />
                  {conditionWords[kind].name}
                </Button>
              ))}
          </div>
          <p className="text-xs text-muted-foreground">
            The limits filled in are somewhat worse than the figures now. They aren&apos;t advice,
            so change them to what would make you think again.
          </p>
        </div>
      </div>
    </DialogForm>
  )
}

const limitOf = (kind: ConditionKind, text: string) =>
  conditionRules[kind].fixed ?? parseLimit(kind, text)

function ConditionField({
  kind,
  text,
  facts,
  startedAt,
  market,
  isBroken,
  isChanged,
  onChange,
  onRemove,
}: Row & {
  facts: Facts
  startedAt: number
  market: Market
  /** Whether it broke with the limit it was saved with */
  isBroken: boolean
  isChanged: boolean
  onChange: (text: string) => void
  onRemove: () => void
}) {
  const id = useId()
  const level = usePreferences((state) => state.level)
  const { name, before, after, help, terms } = conditionWords[kind]
  const { unit, fixed } = conditionRules[kind]
  const limit = limitOf(kind, text)
  const isWrong = limit === null
  return (
    <li className="flex items-start gap-2 py-3 pr-2 pl-4">
      <div className="grid min-w-0 flex-1 gap-1">
        <div
          className={cn('flex items-center gap-x-2 gap-y-1', fixed === undefined && 'flex-wrap')}
        >
          {fixed !== undefined ? (
            <span className="font-medium">{before}</span>
          ) : (
            <>
              <label htmlFor={id} className="font-medium">
                {before}
              </label>
              <span className="flex h-8 items-center gap-1 rounded-lg border border-input bg-inset px-2 focus-within:ring-2 focus-within:ring-ring">
                {unit === 'price' && (
                  <span aria-hidden className="text-muted-foreground">
                    {formatRoundMoney(0, market).replace('0', '')}
                  </span>
                )}
                <input
                  id={id}
                  inputMode="decimal"
                  autoComplete="off"
                  aria-invalid={isWrong}
                  aria-describedby={`${id}-now`}
                  value={text}
                  onChange={({ target }) => onChange(target.value)}
                  className={cn(
                    'min-w-0 bg-transparent text-right font-mono text-base outline-none sm:text-sm',
                    unit === 'price' ? 'w-24' : 'w-12',
                  )}
                />
                {unit === 'percent' && <span className="text-muted-foreground">%</span>}
              </span>
              {after && <span className="font-medium">{after}</span>}
            </>
          )}
          <HelpTip terms={explain(...terms, 'heldBefore')} />
        </div>
        <div id={`${id}-now`} aria-live="polite" className="text-xs text-secondary-foreground">
          {isWrong ? (
            <p className="text-destructive">
              {unit === 'percent' && kind !== 'fall'
                ? 'Enter a number, 0 or higher.'
                : 'Enter a number above 0.'}
            </p>
          ) : (
            <NowAndBefore
              {...{ kind, limit, facts, startedAt, market }}
              isNew={!isBroken || isChanged}
            />
          )}
        </div>
        {isBroken && isChanged && (
          <p className="text-xs text-warning">
            This condition is broken. If you change it, the thesis keeps a note of that.
          </p>
        )}
        {level === 'beginner' && <p className="text-xs text-muted-foreground">{help}</p>}
      </div>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label={`Remove: ${name}`}
        onClick={onRemove}
      >
        <XIcon />
      </Button>
    </li>
  )
}

const recordWords = {
  days: { before: 'on', checks: 'trading days' },
  years: { before: 'in', checks: 'yearly results' },
  payouts: { before: 'at', checks: 'payouts' },
}

/** Whether a condition is true now and how often it was before. */
function NowAndBefore({
  kind,
  limit,
  facts,
  startedAt,
  market,
  isNew,
}: {
  kind: ConditionKind
  limit: number
  facts: Facts
  startedAt: number
  market: Market
  /** Whether checking starts over when it is saved */
  isNew: boolean
}) {
  const { value, holds } = preview(kind, limit, facts, startedAt)
  const record = pastRecord(kind, limit, facts)
  return (
    <p>
      <strong className={cn('font-semibold', holds ? 'text-up' : 'text-warning')}>
        {holds ? 'True now' : 'Not true now'}
      </strong>
      {value !== null && <>: {describeValue(kind, value, market)}</>}.
      {record &&
        ` Held ${recordWords[record.unit].before} ${record.held} of the last ${record.checks} ${recordWords[record.unit].checks}.`}
      {!holds && isNew && ' You are only told about a break once it has been true.'}
    </p>
  )
}
