import { useQuery } from '@tanstack/react-query'
import { CheckIcon, LinkIcon, PlusIcon, XIcon } from 'lucide-react'
import { useState, type ReactNode } from 'react'

import { etfFactsQuery } from '@/data/queries/etf'
import { trustFactsQuery } from '@/data/queries/trust'
import {
  MOST_COMPARED,
  suggestCompanies,
  suggestEtfs,
  suggestTrusts,
  type Comparable,
  type ComparedType,
  type Selection,
} from '@/lib/market/comparison'
import { holdingWords, typeWords } from '@/lib/market/instruments'
import { parseSymbol } from '@/lib/market/symbols'
import type { Etf, Market, Trust } from '@/lib/schemas/market-data'
import { Button } from '@/ui-lib/primitives/button'
import { Skeleton } from '@/ui-lib/primitives/skeleton'

import {
  areEtfs,
  areStocks,
  areTrusts,
  fullName,
  kindOf,
  type Compared,
  type ComparedEtf,
  type ComparedTrust,
} from './compared'
import { LineKey } from './compared-link'

type Examples = Record<Market, { title: string; symbols: string[] }[]>

const stockExamples: Examples = {
  IN: [
    { title: 'IT services', symbols: ['NSE:TCS', 'NSE:INFY', 'NSE:WIPRO'] },
    { title: 'Big banks', symbols: ['NSE:HDFCBANK', 'NSE:ICICIBANK', 'NSE:SBIN'] },
    { title: 'Medicines', symbols: ['NSE:SUNPHARMA', 'NSE:DRREDDY', 'NSE:CIPLA'] },
  ],
  US: [
    { title: 'Technology', symbols: ['NASDAQ:AAPL', 'NASDAQ:MSFT', 'NASDAQ:NVDA'] },
    { title: 'Big banks', symbols: ['NYSE:JPM', 'NYSE:BAC', 'NYSE:AXP'] },
    { title: 'Oil and gas', symbols: ['NYSE:XOM', 'NYSE:CVX'] },
  ],
}
const etfExamples: Examples = {
  IN: [
    { title: 'Two NIFTY 50 funds', symbols: ['NSE:NIFTYBEES', 'NSE:SBINIFTY50'] },
    { title: 'NIFTY 50 or SENSEX', symbols: ['NSE:NIFTYBEES', 'NSE:HDFCSENSEX'] },
    { title: 'Gold', symbols: ['NSE:GOLDBEES', 'NSE:HDFCGOLD'] },
  ],
  US: [
    { title: 'Two S&P 500 funds', symbols: ['NYSE:SPY', 'NYSE:VOO'] },
    { title: 'S&P 500 or Nasdaq-100', symbols: ['NYSE:VOO', 'NASDAQ:QQQ'] },
    { title: 'Gold', symbols: ['NYSE:GLD', 'NYSE:GLDM'] },
  ],
}
const trustExamples: Examples = {
  IN: [
    { title: 'Offices', symbols: ['NSE:EMBASSY', 'NSE:MINDSPACE', 'NSE:BIRET'] },
    { title: 'Power lines', symbols: ['NSE:INDIGRID', 'NSE:PGINVIT'] },
    { title: 'Malls or toll roads', symbols: ['NSE:NXST', 'NSE:IRBINVIT'] },
  ],
  US: [
    { title: 'Shops', symbols: ['NYSE:O', 'NYSE:SPG'] },
    { title: 'Warehouses or storage', symbols: ['NYSE:PLD', 'NYSE:PSA'] },
    { title: 'Towers or data centres', symbols: ['NYSE:AMT', 'NASDAQ:EQIX'] },
  ],
}

export function PickerSkeleton() {
  return <Skeleton className="h-32 rounded-xl" />
}

/** What is compared, with ways to add, remove and share them. */
export function Picker({
  compared,
  leftOut: { unknown, otherMarket, otherType },
  market,
  all,
  onChange,
  search,
}: {
  compared: Compared[]
  /** Symbols from the address that can't be compared with the first one */
  leftOut: Omit<Selection, 'kept'>
  /** Whose examples to show */
  market: Market
  all: Comparable[]
  onChange: (symbols: string[]) => void
  search: ReactNode
}) {
  const symbols = compared.map(({ instrument }) => instrument.symbol)
  const type: ComparedType = compared[0]?.instrument.type ?? 'stock'
  const { many } = typeWords[type]
  const add = (symbol: string) => onChange([...symbols, symbol])
  const isFull = compared.length === MOST_COMPARED
  return (
    <section
      aria-label={compared.length === 0 ? 'What to compare' : `${many} to compare`}
      className="grid grid-cols-1 gap-3 rounded-xl border bg-card p-4 text-sm"
    >
      {compared.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {compared.map(({ instrument, slot }) => (
            <li
              key={instrument.symbol}
              className="flex min-w-0 items-center gap-2 rounded-lg border bg-inset py-1 pr-1 pl-3"
            >
              <LineKey slot={slot} />
              <span className="truncate font-medium">{instrument.name}</span>
              {kindOf(instrument) && (
                <span className="rounded border border-muted-foreground/40 px-1.5 py-0.5 text-2xs text-muted-foreground">
                  {kindOf(instrument)}
                </span>
              )}
              <span className="font-mono text-xs text-muted-foreground">
                {parseSymbol(instrument.symbol).prefix}
              </span>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Remove ${instrument.name}`}
                onClick={() => onChange(symbols.filter((symbol) => symbol !== instrument.symbol))}
              >
                <XIcon />
              </Button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap items-center gap-3">
        {isFull ? (
          <p className="text-muted-foreground">
            You can compare up to {MOST_COMPARED}. Remove one to add another.
          </p>
        ) : (
          search
        )}
        {compared.length > 0 && <ShareButton key={symbols.join()} />}
      </div>
      {unknown.length > 0 && (
        <p role="status" className="text-warning">
          Tickwise covers no stock, ETF, REIT or InvIT called {unknown.join(', ')}, so it is left
          out.
        </p>
      )}
      {otherMarket.length > 0 && (
        <p role="status" className="text-warning">
          {many} are only compared within one market, so {otherMarket.join(', ')} is left out.
        </p>
      )}
      {otherType.length > 0 && (
        <p role="status" className="text-warning">
          {many} are only compared with each other, so {otherType.join(', ')} is left out.
        </p>
      )}
      {!isFull && areStocks(compared) && (
        <Suggestions
          title={`Also in ${compared[0]!.instrument.sector}:`}
          instruments={suggestCompanies(
            compared.map(({ instrument }) => instrument),
            all.filter((instrument) => instrument.type === 'stock'),
          )}
          onAdd={add}
        />
      )}
      {!isFull && areEtfs(compared) && (
        <EtfSuggestions
          compared={compared}
          etfs={all.filter((instrument) => instrument.type === 'etf')}
          onAdd={add}
        />
      )}
      {!isFull && areTrusts(compared) && (
        <TrustSuggestions
          compared={compared}
          trusts={all.filter((instrument) => instrument.type === 'trust')}
          onAdd={add}
        />
      )}
      {compared.length === 0 && (
        <div className="grid gap-2">
          <p className="text-secondary-foreground">
            Add 2 to {MOST_COMPARED} stocks from the same market, or as many ETFs, or REITs and
            InvITs. The first one decides which. Or start with an example:
          </p>
          <Examples title="Stocks" examples={stockExamples[market]} onChoose={onChange} />
          <Examples title="ETFs" examples={etfExamples[market]} onChoose={onChange} />
          <Examples
            title={market === 'US' ? 'REITs' : typeWords.trust.many}
            examples={trustExamples[market]}
            onChoose={onChange}
          />
        </div>
      )}
    </section>
  )
}

const Examples = ({
  title,
  examples,
  onChoose,
}: {
  title: string
  examples: Examples[Market]
  onChoose: (symbols: string[]) => void
}) => (
  <div role="group" aria-label={title} className="flex flex-wrap items-center gap-2">
    <p className="w-28 text-xs text-muted-foreground max-sm:w-full">{title}</p>
    {examples.map((example) => (
      <Button key={example.title} variant="outline" onClick={() => onChoose(example.symbols)}>
        {example.title}
      </Button>
    ))}
  </div>
)

function Suggestions({
  title,
  instruments,
  onAdd,
}: {
  title: string
  instruments: Comparable[]
  onAdd: (symbol: string) => void
}) {
  if (instruments.length === 0) return null
  return (
    <div className="flex flex-wrap items-center gap-2">
      <p className="text-xs text-muted-foreground">{title}</p>
      {instruments.map((instrument) => (
        <Button
          key={instrument.symbol}
          variant="outline"
          size="sm"
          aria-label={`Add ${fullName(instrument)}`}
          onClick={() => onAdd(instrument.symbol)}
          // Names of funds can be longer than a phone is wide
          className="max-w-full min-w-0"
        >
          <PlusIcon />
          <span className="truncate">{fullName(instrument)}</span>
        </Button>
      ))}
    </div>
  )
}

/** An extra, so it never holds up the rest of the picker or shows an error. */
function EtfSuggestions({
  compared,
  etfs,
  onAdd,
}: {
  compared: ComparedEtf[]
  etfs: Etf[]
  onAdd: (symbol: string) => void
}) {
  const { data: facts, isPending } = useQuery(etfFactsQuery(compared[0]!.instrument.market))
  if (isPending) return <Skeleton className="h-7" />
  const { follows, etfs: suggested } = suggestEtfs(
    compared.map(({ instrument }) => instrument),
    etfs,
    facts ?? [],
  )
  return (
    <Suggestions
      title={follows ? `Also follows ${follows}:` : 'Other ETFs:'}
      instruments={suggested}
      onAdd={onAdd}
    />
  )
}

/** The same for REITs and InvITs, which can be suggested together. */
function TrustSuggestions({
  compared,
  trusts,
  onAdd,
}: {
  compared: ComparedTrust[]
  trusts: Trust[]
  onAdd: (symbol: string) => void
}) {
  const { market } = compared[0]!.instrument
  const { data: facts, isPending } = useQuery(trustFactsQuery(market))
  if (isPending) return <Skeleton className="h-7" />
  const { owns, trusts: suggested } = suggestTrusts(
    compared.map(({ instrument }) => instrument),
    trusts,
    facts ?? [],
  )
  return (
    <Suggestions
      title={
        owns
          ? `Also mostly ${holdingWords[owns].toLowerCase()}:`
          : `Other ${market === 'US' ? 'REITs' : typeWords.trust.many}:`
      }
      instruments={suggested}
      onAdd={onAdd}
    />
  )
}

const shareTexts = { ready: 'Copy link', copied: 'Link copied', failed: "Couldn't copy" }

/** The address holds the whole comparison, so copying it is enough. */
function ShareButton() {
  const [state, setState] = useState<keyof typeof shareTexts>('ready')
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setState('copied')
    } catch {
      setState('failed')
    }
  }
  return (
    <Button variant="outline" size="lg" onClick={() => void copy()}>
      {state === 'copied' ? <CheckIcon /> : <LinkIcon />}
      <span aria-live="polite">{shareTexts[state]}</span>
    </Button>
  )
}
