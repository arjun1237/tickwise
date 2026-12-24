import type { ReactNode } from 'react'

import { useLiveQuotes } from '@/data/queries/quotes'
import {
  direction,
  formatAmount,
  formatCount,
  formatGrowth,
  formatRatio,
  formatShare,
} from '@/lib/format/numbers'
import { formatFinancialYear } from '@/lib/format/times'
import { explain, type TermId } from '@/lib/glossary'
import { markets } from '@/lib/market/markets'
import type { Fundamentals } from '@/lib/schemas/fundamentals'
import type { Stock } from '@/lib/schemas/market-data'
import {
  compare,
  debtToEquity,
  dividendYears,
  fiveYearAverage,
  growth,
  keyRatios,
  priceToEarnings,
  returnOnEquity,
  streak,
} from '@/lib/valuation/ratios'
import { usePreferences } from '@/stores/preferences'
import { HelpTip } from '@/ui-lib/common/help-tip'
import { cn } from '@/ui-lib/utils'

import { sectorNote, tileGrid, tileHeight } from './tile-layout'

type Tone = 'good' | 'bad' | 'neutral'

const toneColour: Record<Tone, string> = {
  good: 'text-up',
  bad: 'text-down',
  neutral: 'text-muted-foreground',
}

interface Note {
  text: string
  /** Only colours the text, which has to make sense without it. */
  tone: Tone
}

const neutral = (text: string): Note => ({ text, tone: 'neutral' })

const wording = { above: 'Above', below: 'Below', near: 'Near' }

/** Compares a value with its own average, such as "Below its 5-yr avg of 27.1". */
function againstHistory(
  value: number | null,
  usual: number | null,
  format: (value: number) => string,
  better: 'above' | 'below',
): Note {
  if (value === null || usual === null) return neutral('No average to compare with')
  const standing = compare(value, usual)
  const tone = standing === 'near' ? 'neutral' : standing === better ? 'good' : 'bad'
  return { text: `${wording[standing]} its 5-yr avg of ${format(usual)}`, tone }
}

const formatYearly = (ratio: number) => `${formatGrowth(ratio)}/yr`
const formatDebt = (ratio: number) => formatRatio(ratio, 2)

/** The main ratios, with the price-based ones following the live price. */
export function RatioTiles({ stock, fundamentals }: { stock: Stock; fundamentals: Fundamentals }) {
  const { symbol, market, sharesOutstanding, sector: sectorName } = stock
  const { years, sector } = fundamentals
  const { price } = useLiveQuotes([symbol])[0]!
  const ratios = keyRatios(price, years)
  const latest = years.at(-1)!
  const previous = years.at(-2)

  const inSector = (value: number | null | undefined, format: (value: number) => string) =>
    value == null ? [] : [neutral(`Sector ${format(value)}`)]

  const place = market === 'US' ? 'the US' : markets[market].name
  const debt = streak(years.map(debtToEquity))
  const lastGrowth = growth(latest.earningsPerShare, previous?.earningsPerShare)
  const paid = dividendYears(years)

  return (
    <div className="grid gap-3">
      <ul className={tileGrid}>
        <Tile
          label="P/E ratio"
          term="pe"
          value={ratios.priceToEarnings === null ? null : formatRatio(ratios.priceToEarnings)}
          notes={[
            againstHistory(
              ratios.priceToEarnings,
              fiveYearAverage(years, ({ closingPrice, earningsPerShare }) =>
                priceToEarnings(closingPrice, earningsPerShare),
              ),
              formatRatio,
              'below',
            ),
            ...inSector(sector?.priceToEarnings, formatRatio),
          ]}
          help={
            ratios.priceToEarnings === null
              ? 'Needs a profit, and the company made a loss.'
              : `The price of a share for every ${formatAmount(1, market)} of yearly profit behind it.`
          }
        />
        <Tile
          label="Market cap"
          term="marketCap"
          value={formatAmount(sharesOutstanding * price, market)}
          notes={[neutral(`${formatCount(sharesOutstanding, market)} shares`)]}
          help="What all of the company's shares are worth together."
        />
        <Tile
          label="ROE"
          term="roe"
          value={ratios.returnOnEquity === null ? null : formatShare(ratios.returnOnEquity)}
          notes={[
            againstHistory(
              ratios.returnOnEquity,
              fiveYearAverage(years, returnOnEquity),
              formatShare,
              'above',
            ),
            ...inSector(sector?.returnOnEquity, formatShare),
          ]}
          help={`Yearly profit for every ${formatAmount(100, market)} of shareholders' money.`}
        />
        <Tile
          label="Debt / Equity"
          term="debtToEquity"
          value={ratios.debtToEquity === null ? null : formatDebt(ratios.debtToEquity)}
          notes={
            latest.debt === null
              ? [neutral('Not used for financials')]
              : [
                  debt.years === 0
                    ? neutral('Unchanged from last year')
                    : {
                        text: `${debt.way === 'falling' ? 'Falling' : 'Rising'} for ${debt.years} ${debt.years === 1 ? 'year' : 'years'}`,
                        tone: debt.way === 'falling' ? 'good' : 'bad',
                      },
                  ...inSector(sector?.debtToEquity, formatDebt),
                ]
          }
          help={
            latest.debt === null
              ? 'Lenders borrow as part of their business, so it says little about them.'
              : "Below 1 means it borrowed less than the shareholders' money in it."
          }
        />
        <Tile
          label="EPS growth (3-yr)"
          term="epsGrowth"
          value={ratios.earningsGrowth === null ? null : formatYearly(ratios.earningsGrowth)}
          notes={[
            lastGrowth === null
              ? neutral('No growth rate last year')
              : {
                  text: `${formatGrowth(lastGrowth)} in ${formatFinancialYear(latest.endDate)}`,
                  tone: ({ up: 'good', down: 'bad', flat: 'neutral' } as const)[
                    direction(lastGrowth)
                  ],
                },
            ...inSector(sector?.earningsGrowth, formatYearly),
          ]}
          help="How fast profit per share has grown on average each year."
        />
        <Tile
          label="Dividend yield"
          term="dividendYield"
          value={ratios.dividendYield === null ? null : formatShare(ratios.dividendYield)}
          notes={[
            neutral(
              paid === 0
                ? 'No dividend last year'
                : paid === years.length
                  ? `Paid every year since ${formatFinancialYear(years[0]!.endDate)}`
                  : `Paid ${paid} ${paid === 1 ? 'year' : 'years'} in a row`,
            ),
            ...inSector(sector?.dividendYield, formatShare),
          ]}
          help="Cash paid to shareholders in a year, as a share of the price."
        />
      </ul>
      <p className={sectorNote}>
        {sector ? (
          <>
            Sector figures are the median of the {sectorName} companies that Tickwise covers in{' '}
            {place}. <HelpTip terms={explain('median', 'sector')} className="align-text-bottom" />
          </>
        ) : (
          `Tickwise covers too few ${sectorName} companies in ${place} to compare with the sector.`
        )}
      </p>
    </div>
  )
}

function Tile({
  label,
  term,
  value,
  notes,
  help,
}: {
  label: string
  /** Its entry in the glossary */
  term: TermId
  /** Nothing if the ratio can't be worked out for this company */
  value: string | null
  notes: Note[]
  /** What the ratio means, for beginners */
  help: ReactNode
}) {
  const level = usePreferences((state) => state.level)
  return (
    <li
      className={cn(
        'flex flex-col gap-1 rounded-xl border bg-inset px-3.5 py-3 text-xs',
        tileHeight[level],
      )}
    >
      <div className="flex items-center gap-1">
        <h3 className="text-muted-foreground">{label}</h3>
        <HelpTip terms={explain(term)} />
      </div>
      <p className="font-mono text-xl font-semibold">
        {value ?? (
          <>
            <span aria-hidden>–</span>
            <span className="sr-only">Not available</span>
          </>
        )}
      </p>
      {notes.map(({ text, tone }) => (
        <p key={text} className={toneColour[tone]}>
          {text}
        </p>
      ))}
      {level === 'beginner' && <p className="mt-0.5 text-secondary-foreground">{help}</p>}
    </li>
  )
}
