import type { ReactNode } from 'react'

import { useMeasuredEtfs, useMeasuredStocks, useMeasuredTrusts } from '@/data/queries/screener'
import { useScreens } from '@/data/storage/screens'
import { explain } from '@/lib/glossary'
import type { Market } from '@/lib/schemas/market-data'
import {
  emptyScreen,
  filterRules,
  isEmptyScreen,
  groupsOf,
  runScreen,
  type Group,
  type Measured,
  type Screen,
  type ScreenedInstrument,
  type ScreenedType,
} from '@/lib/screener/filters'
import { ideaOf, ideasFor, type ScreenIdeaId } from '@/lib/screener/ideas'
import { isSameScreen } from '@/lib/screener/link'
import { HelpTip } from '@/ui-lib/common/help-tip'
import { Panel } from '@/ui-lib/common/panel'
import { SectionBoundary } from '@/ui-lib/common/section-boundary'
import { Button } from '@/ui-lib/primitives/button'

import { AddFilter, GroupMenu } from './add-filter'
import { FilterRow } from './filter-row'
import { columns, ideaColumns } from './layout'
import { Results } from './results'
import { SaveForm } from './save-form'
import { SavedScreens } from './saved-screens'
import { ScreenerSkeleton } from './screener-skeleton'
import { groupTexts, ideaWords, nounOf } from './wording'

interface ScreenerProps {
  market: Market
  screen: Screen
  /** A control for each row */
  action?: (instrument: ScreenedInstrument) => ReactNode
  /** `isTyping` while a limit changes with each key */
  onChange: (screen: Screen, isTyping?: boolean) => void
}

/** Filters the stocks, the ETFs or the trusts of one market by what they are and by price. */
export function Screener(props: ScreenerProps) {
  const { type } = props.screen
  const Content = contents[type]
  return (
    <SectionBoundary
      errorTitle={`Couldn't load the ${nounOf(type, props.market)}s and their figures`}
      skeleton={<ScreenerSkeleton type={type} hasIdeas={isEmptyScreen(props.screen)} />}
      resetKey={`${props.market}|${type}`}
    >
      <Content {...props} />
    </SectionBoundary>
  )
}

const RESULTS = 'results'

const Stocks = (props: ScreenerProps) => <Loaded {...props} all={useMeasuredStocks(props.market)} />
const Etfs = (props: ScreenerProps) => <Loaded {...props} all={useMeasuredEtfs(props.market)} />
const Trusts = (props: ScreenerProps) => <Loaded {...props} all={useMeasuredTrusts(props.market)} />
const contents = { stock: Stocks, etf: Etfs, trust: Trusts }

function Loaded({
  market,
  screen,
  all,
  action,
  onChange,
}: ScreenerProps & {
  /** Everything of this type in the market */
  all: Measured[]
}) {
  const { type } = screen
  const noun = nounOf(type, market)
  const { groups } = groupTexts[type]
  const result = runScreen(screen, all)
  const symbols = result.matches.map(({ instrument }) => instrument.symbol)
  const isEmpty = isEmptyScreen(screen)
  const storage = useScreens(market)
  const savedInMarket = Array.isArray(storage) ? storage : []
  const saved = savedInMarket.filter((item) => item.screen.type === type)
  const open = saved.find((item) => isSameScreen(item.screen, screen, market))
  return (
    <div className="grid grid-cols-1 gap-4">
      {isEmpty && <Ideas type={type} onChoose={(id) => onChange(ideaOf(id))} />}
      {saved.length > 0 && (
        <SavedScreens {...{ saved, all, open }} onOpen={(item) => onChange(item.screen)} />
      )}
      <div className={columns}>
        <Panel title="Filters" help={<HelpTip terms={explain('screener', 'screen')} />}>
          <div className="flex flex-wrap gap-2 border-b px-4 py-3">
            <AddFilter
              type={type}
              used={screen.filters.map(({ kind }) => kind)}
              onAdd={(kind) =>
                onChange({
                  ...screen,
                  filters: [...screen.filters, { kind, ...filterRules[kind].start }],
                })
              }
            />
            <GroupMenu
              type={type}
              market={market}
              groups={countGroups(screen, all)}
              chosen={screen.groups}
              onChange={(chosen) => onChange({ ...screen, groups: chosen })}
            />
            {!isEmpty && (
              <Button variant="ghost" onClick={() => onChange(emptyScreen(type))}>
                Clear all
              </Button>
            )}
            {/* Where the results are below the filters, and so out of sight */}
            {!isEmpty && (
              <Button asChild className="lg:hidden">
                <a href={`#${RESULTS}`}>
                  {symbols.length === 0
                    ? 'See what to change'
                    : `See ${symbols.length} ${symbols.length === 1 ? noun : `${noun}s`}`}
                </a>
              </Button>
            )}
          </div>
          <IdeaNote market={market} screen={screen} />
          {screen.filters.length === 0 ? (
            <p className="px-4 py-4 text-sm text-secondary-foreground">
              {isEmpty
                ? `No filters yet, so all ${noun}s are listed. Choose an idea above or add your own.`
                : `Add filters to narrow down these ${groups}.`}
            </p>
          ) : (
            <ul className="divide-y text-sm">
              {screen.filters.map((filter, i) => (
                <FilterRow
                  key={filter.kind}
                  {...{ filter, type, all, market }}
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
                <SaveForm {...{ market, screen, symbols }} saved={savedInMarket} />
              )}
            </div>
          )}
        </Panel>
        <div id={RESULTS} className="grid min-w-0 scroll-mt-12 grid-cols-1">
          <Results {...{ market, screen, all, result, open, action, onChange }} />
        </div>
      </div>
    </div>
  )
}

/**
 * The groups that a market has, and how many are in each. A chosen one stays, or it couldn't be
 * taken back after changing to a market without it.
 */
const countGroups = ({ type, groups }: Screen, all: Measured[]) =>
  groupsOf[type]
    .map((group): [Group, number] => [group, all.filter((one) => one.group === group).length])
    .filter(([group, count]) => count > 0 || groups.includes(group))

function Ideas({ type, onChoose }: { type: ScreenedType; onChoose: (id: ScreenIdeaId) => void }) {
  return (
    <section aria-label="Ideas to start from" className="grid gap-2">
      <h2 className="text-sm font-semibold">What are you looking for?</h2>
      <ul className={ideaColumns[type]}>
        {ideasFor(type).map((id) => (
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
  const id = ideasFor(screen.type).find((idea) => isSameScreen(ideaOf(idea), screen, market))
  if (!id) return null
  const { name, looksFor, canMiss } = ideaWords[id]
  return (
    <div className="grid gap-1 border-b bg-inset px-4 py-3 text-xs text-secondary-foreground">
      <p>
        <strong className="font-semibold text-foreground">{name}.</strong> {looksFor}
      </p>
      <p>
        <strong className="font-semibold text-foreground">Keep in mind:</strong> {canMiss}
        {screen.filters.length > 0 &&
          ' The limits are common rules of thumb, so change them as you like.'}
      </p>
    </div>
  )
}
