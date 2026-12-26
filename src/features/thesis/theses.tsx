import { Link } from '@tanstack/react-router'
import { useState, type ReactNode } from 'react'

import { saveThesis, useTheses } from '@/data/storage/theses'
import { explain } from '@/lib/glossary'
import { parseSymbol } from '@/lib/market/symbols'
import type { Market } from '@/lib/schemas/market-data'
import type { Thesis } from '@/lib/thesis/thesis'
import { HelpTip } from '@/ui-lib/common/help-tip'
import { SectionBoundary } from '@/ui-lib/common/section-boundary'
import { Button } from '@/ui-lib/primitives/button'

import { summaryHeight } from './layout'
import { ThesisCard, ThesisCardSkeleton } from './thesis-card'
import { ThesisForm, ThesisFormSkeleton } from './thesis-form'
import { useBreaks } from './use-breaks'
import { useStock } from './use-stock'

interface ThesesProps {
  /** Its theses come first */
  market: Market
  /** Shows only this stock: its thesis, or the form to write one */
  stock?: string
  isEditing: boolean
  onOpen: (stock?: string, isEditing?: boolean) => void
  /** To choose a stock without a thesis */
  search: (exclude: string[]) => ReactNode
}

/** Every thesis, or the one on a single stock. */
export function Theses(props: ThesesProps) {
  return (
    <SectionBoundary errorTitle="Couldn't open your theses" skeleton={<ThesesSkeleton />}>
      <SavedTheses {...props} />
    </SectionBoundary>
  )
}

const ThesesSkeleton = () => (
  <div className="rounded-xl border bg-card [&>*+*]:border-t">
    <ThesisCardSkeleton conditions={3} />
  </div>
)

function SavedTheses({ market, stock, isEditing, onOpen, search }: ThesesProps) {
  // Not a suspense query: this one reads the browser's own storage
  const theses = useTheses()
  const [deleted, setDeleted] = useState<{ thesis: Thesis; name: string } | null>(null)
  if (!theses) return <ThesesSkeleton />

  const open = theses.find(({ symbol }) => symbol === stock)
  const isOfMarket = ({ symbol }: Thesis) => parseSymbol(symbol).market === market
  const shown = open
    ? [open]
    : [...theses.filter(isOfMarket), ...theses.filter((thesis) => !isOfMarket(thesis))]

  if (stock && (!open || isEditing)) {
    return (
      <div className="grid grid-cols-1 gap-4">
        <AllLink />
        <SectionBoundary
          errorTitle="Couldn't load the figures of this stock"
          skeleton={<ThesisFormSkeleton />}
          resetKey={stock}
        >
          <Editor
            // Another stock starts with an empty form
            key={stock}
            symbol={stock}
            thesis={open}
            onDone={(isSaved) => onOpen(isSaved || open ? stock : undefined)}
          />
        </SectionBoundary>
      </div>
    )
  }
  return (
    <div className="grid grid-cols-1 gap-4">
      {deleted && !theses.some(({ symbol }) => symbol === deleted.thesis.symbol) && (
        <Undo {...deleted} onClose={() => setDeleted(null)} />
      )}
      {open ? (
        <AllLink />
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          {theses.length > 0 && <Summary count={theses.length} />}
          {theses.length > 0 && search(theses.map(({ symbol }) => symbol))}
        </div>
      )}
      {theses.length === 0 && <NoTheses search={search([])} />}
      {shown.map((thesis) => (
        <ThesisCard
          key={thesis.symbol}
          thesis={thesis}
          onEdit={() => onOpen(thesis.symbol, true)}
          onDeleted={(removed, name) => {
            setDeleted({ thesis: removed, name })
            onOpen()
          }}
        />
      ))}
      {shown.length > 0 && (
        <p className="text-xs text-muted-foreground">
          Prices are checked at the close of each trading day and company figures when they come
          out. Tickwise checks while it is open, and then looks back at every day it missed. These
          are facts about your own conditions, not advice.
        </p>
      )}
    </div>
  )
}

function Editor({
  symbol,
  thesis,
  onDone,
}: {
  symbol: string
  thesis: Thesis | undefined
  onDone: (isSaved: boolean) => void
}) {
  const stock = useStock(symbol)
  if (!stock) return <p>Tickwise doesn&apos;t cover {symbol}.</p>
  return <ThesisForm stock={stock} thesis={thesis} onDone={onDone} />
}

const AllLink = () => (
  <Link
    to="/theses"
    className="justify-self-start rounded-sm text-sm text-primary underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring"
  >
    All theses
  </Link>
)

/** Names the theses that need a look, or says that all is well. */
function Summary({ count }: { count: number }) {
  const breaks = useBreaks()
  const broken = breaks.filter((item) => item.broken.length > 0)
  return (
    <div
      role="group"
      aria-label="Summary"
      className={`flex flex-wrap items-center gap-x-1.5 text-sm ${summaryHeight}`}
    >
      {breaks.length < count ? (
        <p className="text-muted-foreground">Checking your conditions…</p>
      ) : broken.length === 0 ? (
        <p>
          No condition has broken.{' '}
          <HelpTip terms={explain('brokenCondition', 'thesis')} className="align-text-bottom" />
        </p>
      ) : (
        <p>
          <strong className="font-semibold text-warning">
            {broken.length} of {count} {count === 1 ? 'thesis' : 'theses'}
          </strong>{' '}
          {broken.length === 1 ? 'has' : 'have'} a condition that no longer holds:{' '}
          {broken.map(({ thesis: { symbol } }, i) => (
            <span key={symbol}>
              {i > 0 && ', '}
              <Link
                to="/theses"
                search={{ stock: symbol }}
                className="rounded-sm text-primary underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {parseSymbol(symbol).ticker}
              </Link>
            </span>
          ))}{' '}
          <HelpTip terms={explain('brokenCondition', 'thesis')} className="align-text-bottom" />
        </p>
      )}
    </div>
  )
}

function NoTheses({ search }: { search: ReactNode }) {
  return (
    <div className="grid justify-items-center gap-3 rounded-xl border bg-card px-4 py-14 text-center">
      <p className="text-lg font-semibold">Write down why, before you forget</p>
      <p className="max-w-prose text-sm text-muted-foreground">
        Note why you own or want a stock and what has to stay true for that. Tickwise checks it
        against prices and company results, and tells you when something no longer holds.
      </p>
      {search}
    </div>
  )
}

function Undo({ thesis, name, onClose }: { thesis: Thesis; name: string; onClose: () => void }) {
  const [hasFailed, setFailed] = useState(false)
  return (
    <div
      role="status"
      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-card px-4 py-2 text-sm"
    >
      <p>
        {hasFailed ? "Couldn't put it back. Try again." : `Your thesis on ${name} was deleted.`}
      </p>
      <div className="flex gap-2">
        <Button
          variant="outline"
          onClick={() => void saveThesis(thesis).then(onClose, () => setFailed(true))}
        >
          Undo
        </Button>
        <Button variant="ghost" onClick={onClose}>
          Close
        </Button>
      </div>
    </div>
  )
}
