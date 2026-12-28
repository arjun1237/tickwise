import { ArrowLeftRightIcon, CheckIcon } from 'lucide-react'

import { useCompanies } from '@/data/queries/ratios'
import { formatRoughShare } from '@/lib/format/numbers'
import { explain } from '@/lib/glossary'
import { choosePair } from '@/lib/market/comparison'
import { parseSymbol } from '@/lib/market/symbols'
import { factors, fight, type Battle, type Pair, type Round } from '@/lib/valuation/battle'
import { usePreferences, type Level } from '@/stores/preferences'
import { Radar } from '@/ui-lib/charts/radar'
import { HelpTip } from '@/ui-lib/common/help-tip'
import { Panel } from '@/ui-lib/common/panel'
import { SectionBoundary } from '@/ui-lib/common/section-boundary'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
} from '@/ui-lib/primitives/select'
import { Skeleton } from '@/ui-lib/primitives/skeleton'
import { cn } from '@/ui-lib/utils'

import { factorTexts } from './battle-factors'
import { slotColour, type ComparedStock } from './compared'
import { LineKey, InstrumentLink } from './compared-link'

// Shared with the skeleton, so both take up the same space
const layout = 'grid grid-cols-1 gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_24rem]'
/** On phones, the two dropdowns are above the score. */
const scoreHeight = (canChoose: boolean) =>
  canChoose ? 'min-h-[8.5rem] sm:min-h-[6.5rem]' : 'min-h-[5.5rem]'
const rowHeight: Record<Level, string> = {
  beginner: 'h-[7.5rem] sm:h-[4.25rem]',
  pro: 'h-[3.5rem]',
}
const verdictHeight = 'min-h-[9.5rem] sm:min-h-[4rem]'
const radarHeight = 'min-h-[23rem]'

const tickerOf = ({ instrument }: ComparedStock) => parseSymbol(instrument.symbol).ticker

interface BattlePanelProps {
  compared: ComparedStock[]
  /** The two symbols from the address, or nothing for the first two stocks */
  wanted: string[]
  onPairChange: (pair: string[]) => void
}

/** Two of the compared stocks against each other, factor by factor. */
export function BattlePanel({ compared, wanted, onPairChange }: BattlePanelProps) {
  const chosen = choosePair(
    wanted,
    compared.map(({ instrument }) => instrument.symbol),
  )
  if (!chosen) return null
  const [first, second] = chosen.map((symbol) =>
    compared.find(({ instrument }) => instrument.symbol === symbol)!,
  ) as Pair<ComparedStock>

  return (
    <Panel
      title="Battle"
      note="Two stocks, six rounds"
      help={<HelpTip terms={explain('battle', 'factorRadar')} />}
    >
      <SectionBoundary
        errorTitle="Couldn't load the battle"
        skeleton={<BattleSkeleton canChoose={compared.length > 2} />}
        resetKey={first.instrument.market}
      >
        <BattleContent pair={[first, second]} compared={compared} onPairChange={onPairChange} />
      </SectionBoundary>
    </Panel>
  )
}

function BattleSkeleton({ canChoose }: { canChoose: boolean }) {
  const level = usePreferences((state) => state.level)
  return (
    <div className={layout}>
      <div className="grid content-start gap-3">
        <Skeleton className={scoreHeight(canChoose)} />
        <div className="grid overflow-hidden rounded-xl border">
          {factors.map((factor) => (
            <div key={factor} className={cn('grid p-2', rowHeight[level])}>
              <Skeleton />
            </div>
          ))}
        </div>
        <Skeleton className={verdictHeight} />
      </div>
      <Skeleton className={radarHeight} />
    </div>
  )
}

interface PairProps {
  pair: Pair<ComparedStock>
  /** All stocks that can be chosen */
  compared: ComparedStock[]
  onPairChange: (pair: string[]) => void
}

function BattleContent({ pair, ...choice }: PairProps) {
  const market = useCompanies(pair[0].instrument.market)
  const [first, second] = pair.map(({ instrument }) =>
    market.find(({ symbol }) => symbol === instrument.symbol),
  )
  if (!first || !second) return <p className="p-4 text-sm">There are no figures to compare.</p>

  const battle = fight([first, second], market)
  return (
    <div className={layout}>
      <div className="grid grid-cols-1 content-start gap-3">
        <Score pair={pair} battle={battle} {...choice} />
        <table className="w-full table-fixed border-separate border-spacing-0 overflow-hidden rounded-xl border text-sm">
          <caption className="sr-only">The rounds of the battle</caption>
          <colgroup>
            <col />
            <col className="w-[44%] sm:w-1/2" />
            <col />
          </colgroup>
          <thead className="sr-only">
            <tr>
              <th scope="col">{tickerOf(pair[0])}</th>
              <th scope="col">Round</th>
              <th scope="col">{tickerOf(pair[1])}</th>
            </tr>
          </thead>
          <tbody className="[&_tr:not(:first-child)>*]:border-t">
            {battle.rounds.map((round) => {
              const { show } = factorTexts[round.factor]
              return (
                <RoundRow
                  key={round.factor}
                  round={round}
                  figures={[show(first), show(second)]}
                  pair={pair}
                />
              )
            })}
          </tbody>
        </table>
        <Verdict pair={pair} battle={battle} />
      </div>
      <FactorRadar pair={pair} rounds={battle.rounds} />
    </div>
  )
}

function Score({
  battle: { wins, close, rounds },
  ...choice
}: PairProps & {
  battle: Battle
}) {
  const canChoose = choice.compared.length > 2
  const unknown = rounds.filter(({ result }) => result === 'unknown').length
  const others = [
    close > 0 && `${close} too close to call`,
    unknown > 0 && `${unknown} not counted`,
  ]
  return (
    <div
      className={cn(
        'grid content-center items-center gap-x-2 rounded-xl bg-inset p-2 text-xs sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:gap-x-4 sm:text-sm',
        canChoose ? 'grid-cols-2 gap-y-1.5' : 'grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]',
        scoreHeight(canChoose),
      )}
    >
      <Fighter side={0} {...choice} />
      <p
        className={cn(
          'text-center font-mono text-2xl font-bold sm:text-3xl',
          canChoose && 'max-sm:order-1 max-sm:col-span-2',
        )}
      >
        <span className="sr-only">Rounds won: </span>
        {wins[0]}
        <span className="mx-1 text-muted-foreground sm:mx-1.5">:</span>
        {wins[1]}
      </p>
      <Fighter side={1} {...choice} />
      <p
        className={cn(
          'text-center text-xs text-muted-foreground',
          canChoose ? 'order-2 col-span-2 sm:col-span-3' : 'col-span-3',
        )}
      >
        {['Rounds won', ...others.filter(Boolean)].join(' · ')}
      </p>
    </div>
  )
}

/** One side of the battle. It is a dropdown when there are more stocks to choose from. */
function Fighter({ side, pair, compared, onPairChange }: PairProps & { side: 0 | 1 }) {
  const [mine, other] = [pair[side], pair[side === 0 ? 1 : 0]]
  const name = (
    <span className="block truncate text-xs text-muted-foreground">{mine.instrument.name}</span>
  )
  if (compared.length <= 2) {
    return (
      <div className={cn('min-w-0', side === 0 && 'text-right')}>
        <InstrumentLink compared={mine} />
        {name}
      </div>
    )
  }

  /** Choosing the stock on the other side swaps the two. */
  const choose = (symbol: string) => {
    const opponent =
      symbol === other.instrument.symbol ? mine.instrument.symbol : other.instrument.symbol
    onPairChange(side === 0 ? [symbol, opponent] : [opponent, symbol])
  }
  return (
    <Select value={mine.instrument.symbol} onValueChange={choose}>
      <SelectTrigger
        aria-label={`${side === 0 ? 'First' : 'Second'} stock of the battle: ${tickerOf(mine)}`}
        className={cn(
          'w-full min-w-0 cursor-pointer rounded-xl border-border bg-card text-left text-xs hover:border-muted-foreground/60 data-[size=default]:h-12 data-[state=open]:border-primary max-sm:gap-1 max-sm:pr-1 max-sm:pl-1.5 sm:max-w-64 sm:pr-3 sm:pl-3.5 sm:text-base sm:data-[size=default]:h-14 dark:bg-card dark:hover:bg-card [&>svg]:transition-transform data-[state=open]:[&>svg]:rotate-180',
          side === 0 && 'justify-self-end',
        )}
      >
        <span className="min-w-0">
          <span className="flex items-center gap-1 font-semibold tracking-tight sm:gap-2">
            <LineKey slot={mine.slot} />
            {tickerOf(mine)}
          </span>
          {name}
        </span>
      </SelectTrigger>
      <SelectContent
        position="popper"
        align={side === 0 ? 'end' : 'start'}
        sideOffset={4}
        collisionPadding={8}
        className="max-w-(--radix-select-content-available-width) min-w-64 rounded-xl shadow-lg"
      >
        <SelectGroup>
          {compared.map((item) => (
            <SelectItem
              key={item.instrument.symbol}
              value={item.instrument.symbol}
              className={cn(item === other && 'pr-2.5')}
            >
              <span className="flex w-full min-w-0 items-center gap-3">
                <LineKey slot={item.slot} />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold tracking-tight">{tickerOf(item)}</span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {item.instrument.name}
                  </span>
                </span>
                {item === other && (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-2xs text-muted-foreground">
                    <ArrowLeftRightIcon aria-hidden className="size-3" />
                    Swap
                  </span>
                )}
              </span>
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  )
}

function RoundRow({
  round: { factor, result, isKnown, standings },
  figures,
  pair,
}: {
  round: Round
  figures: Pair<string | null>
  pair: Pair<ComparedStock>
}) {
  const level = usePreferences((state) => state.level)
  const { name, figure, term, win } = factorTexts[factor]
  const without = pair.filter((_, side) => !isKnown[side]).map(tickerOf)
  const outcome =
    result === 'unknown'
      ? level === 'pro'
        ? 'Not counted'
        : `No figure for ${without.join(' or ')}, so it doesn't count`
      : result === 'close'
        ? 'Too close to call'
        : win(tickerOf(pair[result]))

  const cell = (side: 0 | 1) => (
    <td className={cn('px-1.5 sm:px-4', result === side && 'bg-up/10')}>
      <Figure
        text={figures[side]}
        isWinner={result === side}
        standing={level === 'pro' ? standings[side] : null}
        isLeft={side === 0}
      />
    </td>
  )
  return (
    <tr className={rowHeight[level]}>
      {cell(0)}
      <th scope="row" className="px-1 text-center font-normal">
        <span className="flex flex-wrap items-center justify-center gap-x-1.5">
          <span className="font-semibold">{name}</span>
          <span className="text-xs text-muted-foreground">{figure}</span>
          <HelpTip terms={explain(term)} />
        </span>
        {(level === 'beginner' || typeof result === 'string') && (
          <span className="block text-xs text-secondary-foreground">{outcome}</span>
        )}
      </th>
      {cell(1)}
    </tr>
  )
}

function Figure({
  text,
  isWinner,
  standing,
  isLeft,
}: {
  text: string | null
  isWinner: boolean
  /** Only for Pro */
  standing: number | null
  isLeft: boolean
}) {
  return (
    <span className={cn('flex flex-col', isLeft ? 'items-end' : 'items-start')}>
      <span
        className={cn(
          'inline-flex items-center gap-1 font-mono text-xs whitespace-nowrap sm:text-sm',
          isWinner && 'font-semibold',
        )}
      >
        {isWinner && (
          <>
            <CheckIcon aria-hidden className="size-3.5 shrink-0 text-up" />
            <span className="sr-only">Wins: </span>
          </>
        )}
        {text ?? (
          <span className="text-muted-foreground">
            <span aria-hidden>–</span>
            <span className="sr-only">Not available</span>
          </span>
        )}
      </span>
      {standing !== null && (
        <span className="text-2xs text-muted-foreground">beats {formatRoughShare(standing)}</span>
      )}
    </span>
  )
}

const lists = new Intl.ListFormat('en-GB', { type: 'conjunction' })

/** Names what each side is ahead on, and never an overall winner, which would read as advice. */
function Verdict({ pair, battle: { rounds } }: { pair: Pair<ComparedStock>; battle: Battle }) {
  const [first, second] = pair.map((_, side) =>
    rounds
      .filter(({ result }) => result === side)
      .map(({ factor }) => factorTexts[factor].name.toLowerCase()),
  ) as Pair<string[]>
  const ahead = (side: 0 | 1, names: string[]) =>
    `${tickerOf(pair[side])} is ahead on ${lists.format(names)}`

  let text = 'Neither is clearly ahead on any round.'
  if (first.length > 0 && second.length > 0) {
    text = `${ahead(0, first)}. ${ahead(1, second)}. The score counts all rounds the same, so ask which of them matter to you.`
  } else if (first.length > 0 || second.length > 0) {
    text = `${first.length > 0 ? ahead(0, first) : ahead(1, second)}, and the other one on nothing. Check whether its price already reflects that.`
  }
  const isAcrossSectors = pair[0].instrument.sector !== pair[1].instrument.sector
  return (
    <div className={cn('grid content-start gap-1 text-sm', verdictHeight)}>
      <p>{text}</p>
      <p className="text-xs text-muted-foreground">
        {isAcrossSectors &&
          'They are in different sectors, where normal P/E and debt differ, so take those rounds lightly. '}
        Past figures only, not a reason to buy or sell.
      </p>
    </div>
  )
}

/** With fewer axes there is no shape to see. */
const FEWEST_AXES = 3

function FactorRadar({ pair, rounds }: { pair: Pair<ComparedStock>; rounds: Round[] }) {
  const market = pair[0].instrument.market === 'IN' ? 'Indian' : 'US'
  // A missing figure would look like the worst one, so its axis is left out
  const axes = rounds.flatMap(({ factor, standings: [first, second] }) =>
    first === null || second === null
      ? []
      : [{ name: factorTexts[factor].name, values: [first, second] as Pair<number> }],
  )
  const inWords = axes.map(
    ({ name, values }) =>
      `${name}: ${pair.map((item, side) => `${tickerOf(item)} ${formatRoughShare(values[side]!)}`).join(', ')}`,
  )
  return (
    <div
      className={cn(
        'grid content-center justify-items-center gap-2 rounded-xl border p-3',
        radarHeight,
      )}
    >
      {axes.length < FEWEST_AXES ? (
        <p className="text-sm text-muted-foreground">Too few figures for a radar.</p>
      ) : (
        <>
          <Radar
            className="w-full max-w-[24rem]"
            label={`Share of the other ${market} stocks on Tickwise that each one beats. ${inWords.join('. ')}`}
            axes={axes.map(({ name }) => name)}
            series={pair.map((item, side) => ({
              id: item.instrument.symbol,
              colour: slotColour(item.slot),
              isDashed: side === 1,
              values: axes.map(({ values }) => values[side]!),
            }))}
          />
          <ul aria-hidden className="flex flex-wrap justify-center gap-x-4 text-xs font-semibold">
            {pair.map((item, side) => (
              <li key={item.instrument.symbol} className="flex items-center gap-1.5">
                <span
                  className={cn('w-5 border-t-2', side === 1 && 'border-dashed')}
                  style={{ borderColor: slotColour(item.slot) }}
                />
                {tickerOf(item)}
              </li>
            ))}
          </ul>
          <p className="text-center text-xs text-muted-foreground">
            Further out is better. The edge means ahead of all other {market} stocks on Tickwise,
            and the second ring ahead of half of them.
          </p>
        </>
      )}
    </div>
  )
}
