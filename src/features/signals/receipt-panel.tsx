import { useSuspenseQuery } from '@tanstack/react-query'
import { useDeferredValue } from 'react'

import { recordQuery } from '@/data/queries/record'
import { formatPercent } from '@/lib/format/numbers'
import { formatMonth } from '@/lib/format/times'
import { explain } from '@/lib/glossary'
import { marketDate } from '@/lib/market/sessions'
import { parseSymbol } from '@/lib/market/symbols'
import type { Horizon } from '@/lib/schemas/chart'
import type { Signal } from '@/lib/signals/backtest'
import { MIN_TRADES, type Receipt } from '@/lib/signals/receipt'
import { useChartStore } from '@/stores/chart'
import { usePreferences } from '@/stores/preferences'
import { HelpTip } from '@/ui-lib/common/help-tip'
import { Panel } from '@/ui-lib/common/panel'
import { SectionBoundary } from '@/ui-lib/common/section-boundary'
import { cn } from '@/ui-lib/utils'

import { RECEIPT_SECTION, receiptGrid, receiptTiles } from './layout'
import { MarketRecord } from './market-record'
import { PastTrades, UnfinishedTrade } from './past-trades'
import { ReceiptSkeleton } from './receipt-skeleton'
import { Tile } from './tile'
import { WinRateBar } from './win-rate-bar'
import { wording, type Noun } from './wording'

/** How the buy zones of the chosen horizon did on this stock or ETF in the past. */
export function ReceiptPanel({ symbol, noun = 'stock' }: { symbol: string; noun?: Noun }) {
  const horizon = useChartStore((state) => state.horizon)
  // Deferred, so the old receipt stays visible until the new history is tested
  const shownSymbol = useDeferredValue(symbol)
  const shownHorizon = useDeferredValue(horizon)
  const isChanging = shownSymbol !== symbol || shownHorizon !== horizon
  const key = `${shownSymbol} ${shownHorizon}`
  return (
    <div id={RECEIPT_SECTION} tabIndex={-1} className="grid scroll-mt-12 grid-cols-1 outline-none">
      <Panel
        title={`Signal receipt · ${wording[shownHorizon].label}`}
        help={<HelpTip terms={explain('signalReceipt')} />}
        note="What these buy zones did on past prices, after costs"
      >
        <SectionBoundary
          errorTitle="Couldn't load the signal receipt"
          skeleton={<ReceiptSkeleton />}
          resetKey={key}
        >
          <div
            aria-busy={isChanging}
            className={cn('transition-opacity', isChanging && 'opacity-50')}
          >
            <CurrentReceipt key={key} symbol={shownSymbol} horizon={shownHorizon} noun={noun} />
          </div>
        </SectionBoundary>
      </Panel>
    </div>
  )
}

function CurrentReceipt({
  symbol,
  horizon,
  noun,
}: {
  symbol: string
  horizon: Horizon
  noun: Noun
}) {
  const { data: record } = useSuspenseQuery(recordQuery(symbol, horizon))
  const level = usePreferences((state) => state.level)
  const { market } = parseSymbol(symbol)
  const { receipt, trades, openTrade, testedFrom } = record
  const since = testedFrom === null ? null : formatMonth(marketDate(testedFrom, market))
  const { title, text } = summarise(record, since, noun)
  return (
    <div className={receiptGrid}>
      <div className="grid grid-cols-1 content-start gap-4">
        <div className="grid gap-1.5">
          <p className="text-xl font-semibold">{title}</p>
          <p className="text-secondary-foreground">{text}</p>
        </div>
        {receipt?.winRate != null && receipt.winRange && (
          <WinRateBar winRate={receipt.winRate} range={receipt.winRange} receipt={receipt} />
        )}
        {receipt && <Tiles receipt={receipt} since={since} />}
        {/* Tests every stock, which says little about a fund */}
        {noun === 'stock' && (receipt?.winRate ?? null) === null && (
          <MarketRecord market={market} horizon={horizon} />
        )}
        {level === 'beginner' && (
          <p className="rounded-lg border bg-inset px-3 py-2.5 text-xs leading-relaxed text-secondary-foreground">
            <strong className="font-semibold text-primary">How to read it:</strong> look at the
            comparison with buying at any time before the win rate. A setup that wins often but does
            no better than that has only followed the {noun}.
          </p>
        )}
        <p className="text-xs text-muted-foreground">
          A test on past prices, not a forecast and not advice to buy.
        </p>
      </div>
      <div className="grid grid-cols-1 content-start gap-3">
        <h3 className="font-semibold text-secondary-foreground">Past trades</h3>
        {openTrade && (
          <UnfinishedTrade trade={openTrade} symbol={symbol} market={market} horizon={horizon} />
        )}
        {trades.length > 0 ? (
          <PastTrades trades={trades} market={market} horizon={horizon} />
        ) : (
          <p className="text-secondary-foreground">There are no finished trades to show.</p>
        )}
      </div>
    </div>
  )
}

const verdictsOn = (noun: Noun) => ({
  better: {
    title: 'Better than buying at any time',
    text: 'The average result was higher by more than chance usually explains. Still, among many stocks and ETFs a few look this good by luck alone.',
  },
  similar: {
    title: 'About the same as buying at any time',
    text: `The difference is small enough to be chance. Waiting for the zone has made no clear difference on this ${noun}.`,
  },
  worse: {
    title: 'Worse than buying at any time',
    text: `The average result was lower by more than chance usually explains. Waiting for the zone has not paid off on this ${noun}.`,
  },
})

function summarise({ receipt }: Signal, since: string | null, noun: Noun) {
  if (since === null) {
    return {
      title: 'Too little history to test',
      text: 'There are too few past prices to work out the averages it needs.',
    }
  }
  if (!receipt) {
    return {
      title: 'No finished trades yet',
      text: `This setup hasn't finished a trade on this ${noun} since ${since}, so there is nothing to judge it by.`,
    }
  }
  if (receipt.verdict !== 'too-few') return verdictsOn(noun)[receipt.verdict]
  const { count } = receipt
  return {
    title: 'Too few trades to judge',
    text: `Only ${count} finished ${count === 1 ? 'trade' : 'trades'} since ${since}. Below ${MIN_TRADES} trades, luck decides too much for a win rate to mean anything.`,
  }
}

function Tiles({ receipt, since }: { receipt: Receipt; since: string | null }) {
  const { count, wins, average, best, worst, anyTime, winRate } = receipt
  return (
    <dl className={receiptTiles}>
      <Tile label="Trades" value={String(count)} note={`since ${since}`} />
      <Tile
        label="Average"
        term="averageResult"
        value={formatPercent(average)}
        note={`Any time ${formatPercent(anyTime.average)}`}
      />
      {winRate === null ? (
        <Tile label="Won" value={`${wins} of ${count}`} note="after costs" />
      ) : (
        <Tile label="Best trade" value={formatPercent(best)} note="after costs" />
      )}
      <Tile label="Worst trade" value={formatPercent(worst)} note="after costs" />
    </dl>
  )
}
