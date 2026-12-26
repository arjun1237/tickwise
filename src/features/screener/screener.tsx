import type { ReactNode } from 'react'

import { useMeasuredMarket } from '@/data/queries/screener'
import { useScreens } from '@/data/storage/screens'
import { explain } from '@/lib/glossary'
import type { Market, Sector, Stock } from '@/lib/schemas/market-data'
import {
  emptyScreen,
  filterRules,
  isEmptyScreen,
  runScreen,
  type Measured,
  type Screen,
} from '@/lib/screener/filters'
import { screenIdeaIds, screenIdeas, type ScreenIdeaId } from '@/lib/screener/ideas'
import { isSameScreen } from '@/lib/screener/link'
import { HelpTip } from '@/ui-lib/common/help-tip'
import { Panel } from '@/ui-lib/common/panel'
import { SectionBoundary } from '@/ui-lib/common/section-boundary'
import { Button } from '@/ui-lib/primitives/button'

import { AddFilter, SectorMenu } from './add-filter'
import { FilterRow } from './filter-row'
import { columns } from './layout'
import { Results } from './results'
import { SaveForm } from './save-form'
import { SavedScreens } from './saved-screens'
import { ScreenerSkeleton } from './screener-skeleton'
import { ideaWords } from './wording'

interface ScreenerProps {
  market: Market
  screen: Screen
  /** A control for each stock that matches */
  action?: (stock: Stock) => ReactNode
  /** `isTyping` while a limit changes with each key */
  onChange: (screen: Screen, isTyping?: boolean) => void
}

/** Filters the stocks of one market by company figures and by price. */
export function Screener(props: ScreenerProps) {
  return (
    <SectionBoundary
      errorTitle="Couldn't load the stocks and their figures"
      skeleton={<ScreenerSkeleton hasIdeas={isEmptyScreen(props.screen)} />}
      resetKey={props.market}
    >
      <Loaded {...props} />
    </SectionBoundary>
  )
}

const RESULTS = 'results'

const ideaOf = (id: ScreenIdeaId): Screen => ({ sectors: [], filters: [...screenIdeas[id]] })

function Loaded({ market, screen, action, onChange }: ScreenerProps) {
  const stocks = useMeasuredMarket(market)
  const result = runScreen(screen, stocks)
  const symbols = result.matches.map(({ stock }) => stock.symbol)
  const isEmpty = isEmptyScreen(screen)
  const storage = useScreens(market)
  const saved = Array.isArray(storage) ? storage : []
  const open = saved.find((item) => isSameScreen(item.screen, screen, market))
  return (
    <div className="grid grid-cols-1 gap-4">
      {isEmpty && <Ideas onChoose={(id) => onChange(ideaOf(id))} />}
      {saved.length > 0 && (
        <SavedScreens {...{ saved, stocks, open }} onOpen={(item) => onChange(item.screen)} />
      )}
      <div className={columns}>
        <Panel title="Filters" help={<HelpTip terms={explain('screener', 'screen')} />}>
          <div className="flex flex-wrap gap-2 border-b px-4 py-3">
            <AddFilter
              used={screen.filters.map(({ kind }) => kind)}
              onAdd={(kind) =>
                onChange({
                  ...screen,
                  filters: [...screen.filters, { kind, ...filterRules[kind].start }],
                })
              }
            />
            <SectorMenu
              sectors={countSectors(stocks)}
              chosen={screen.sectors}
              onChange={(sectors) => onChange({ ...screen, sectors })}
            />
            {!isEmpty && (
              <Button variant="ghost" onClick={() => onChange(emptyScreen)}>
                Clear all
              </Button>
            )}
            {/* Where the results are below the filters, and so out of sight */}
            {!isEmpty && (
              <Button asChild className="lg:hidden">
                <a href={`#${RESULTS}`}>
                  {symbols.length === 0
                    ? 'See what to change'
                    : `See ${symbols.length} ${symbols.length === 1 ? 'stock' : 'stocks'}`}
                </a>
              </Button>
            )}
          </div>
          <IdeaNote market={market} screen={screen} />
          {screen.filters.length === 0 ? (
            <p className="px-4 py-4 text-sm text-secondary-foreground">
              {isEmpty
                ? 'No filters yet, so all stocks are listed. Choose an idea above or add your own.'
                : 'Add filters to narrow down these sectors.'}
            </p>
          ) : (
            <ul className="divide-y text-sm">
              {screen.filters.map((filter, i) => (
                <FilterRow
                  key={filter.kind}
                  {...{ filter, stocks, market }}
                  effect={result.effects[i]!}
                  found={result.matches.length}
                  onChange={(next) =>
                    onChange(
                      { ...screen, filters: screen.filters.with(i, next) },
                      filterRules[filter.kind].unit !== 'side',
                    )
                  }
                  onRemove={() =>
                    onChange({ ...screen, filters: screen.filters.filter((_, j) => j !== i) })
                  }
                />
              ))}
            </ul>
          )}
          {!isEmpty && (
            <div className="border-t px-4 py-3">
              {storage === 'blocked' ? (
                <p className="text-xs text-muted-foreground">
                  Your browser blocks storage, so screens can&apos;t be saved. Copy the address of
                  this page instead.
                </p>
              ) : open ? (
                <p className="text-xs text-secondary-foreground">
                  Saved as <strong className="font-semibold">{open.name}</strong>. Change a filter
                  to save it again.
                </p>
              ) : (
                <SaveForm {...{ market, screen, symbols, saved }} />
              )}
            </div>
          )}
        </Panel>
        <div id={RESULTS} className="grid min-w-0 scroll-mt-12 grid-cols-1">
          <Results {...{ market, screen, stocks, result, open, action, onChange }} />
        </div>
      </div>
    </div>
  )
}

/** The sectors of a market and how many stocks each has, by name. */
function countSectors(stocks: Measured[]) {
  const counts = new Map<Sector, number>()
  for (const { stock } of stocks) counts.set(stock.sector, (counts.get(stock.sector) ?? 0) + 1)
  return [...counts].sort(([a], [b]) => a.localeCompare(b))
}

function Ideas({ onChoose }: { onChoose: (id: ScreenIdeaId) => void }) {
  return (
    <section aria-label="Ideas to start from" className="grid gap-2">
      <h2 className="text-sm font-semibold">What are you looking for?</h2>
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {screenIdeaIds.map((id) => (
          <li key={id} className="relative rounded-xl border bg-card p-4 text-sm hover:bg-accent">
            <button
              type="button"
              onClick={() => onChoose(id)}
              className="font-semibold outline-none after:absolute after:inset-0 after:rounded-xl focus-visible:after:ring-2 focus-visible:after:ring-ring"
            >
              {ideaWords[id].name}
            </button>
            <p className="text-secondary-foreground">{ideaWords[id].looksFor}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** What an idea can get wrong, for as long as its limits weren't changed. */
function IdeaNote({ market, screen }: { market: Market; screen: Screen }) {
  const id = screenIdeaIds.find((idea) => isSameScreen(ideaOf(idea), screen, market))
  if (!id) return null
  const { name, looksFor, canMiss } = ideaWords[id]
  return (
    <div className="grid gap-1 border-b bg-inset px-4 py-3 text-xs text-secondary-foreground">
      <p>
        <strong className="font-semibold text-foreground">{name}.</strong> {looksFor}
      </p>
      <p>
        <strong className="font-semibold text-foreground">Keep in mind:</strong> {canMiss} The
        limits are common rules of thumb, so change them as you like.
      </p>
    </div>
  )
}
