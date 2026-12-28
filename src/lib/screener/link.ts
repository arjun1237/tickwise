import type { Market } from '@/lib/schemas/market-data'

import {
  groupsOf,
  kindsOf,
  screenedTypes,
  type Filter,
  type Screen,
  type ScreenedType,
} from './filters'
import { limitToText, parseLimit } from './words'

/** A screen in the address of the page, to share it as a link. */
export interface ScreenSearch {
  /** A screen is about one market. */
  market?: Market
  /** Left out for stocks, as in links from while there was nothing else */
  type?: 'etf'
  /** Such as `Technology,Health Care` */
  sectors?: string
  /** What ETFs hold, such as `manySectors,gold` */
  holds?: string
  /** Such as `returnOnEquity:15..,priceToEarnings:..20`, with limits as the user types them */
  filters?: string
}

export function toSearch({ type, groups, filters }: Screen, market: Market): ScreenSearch {
  const write = (filter: Filter, limit: number | undefined) =>
    limit === undefined ? '' : limitToText(filter.kind, limit, market)
  return {
    market,
    ...(type === 'etf' && { type }),
    [type === 'etf' ? 'holds' : 'sectors']: groups.join(',') || undefined,
    filters:
      filters
        .map(
          (filter) => `${filter.kind}:${write(filter, filter.min)}..${write(filter, filter.max)}`,
        )
        .join(',') || undefined,
  }
}

const readType = (type: unknown): ScreenedType =>
  screenedTypes.find((option) => option === type) ?? 'stock'

/** The screen in an address. Leaves out what can't be used, as links can be old or mistyped. */
export function fromSearch(
  search: Partial<Record<keyof ScreenSearch, unknown>>,
  market: Market,
): Screen {
  const type = readType(search.type)
  const parts = (text: unknown) => (typeof text === 'string' ? text.split(',') : [])
  const chosen = parts(type === 'etf' ? search.holds : search.sectors)
  const read = parts(search.filters).flatMap((part): Filter[] => {
    const [, name, min = '', max = ''] = /^(\w+):(.*)\.\.(.*)$/.exec(part) ?? []
    const kind = kindsOf[type].find((option) => option === name)
    if (!kind) return []
    const limits = { min: parseLimit(kind, min, market), max: parseLimit(kind, max, market) }
    return limits.min === null || limits.max === null
      ? []
      : [withoutEmpty({ kind, min: limits.min, max: limits.max })]
  })
  return {
    type,
    groups: groupsOf[type].filter((group) => chosen.includes(group)),
    filters: read.filter(({ kind }, i) => read.findIndex((other) => other.kind === kind) === i),
  }
}

/** Drops limits that aren't there, so that equal filters look equal. */
function withoutEmpty({ kind, min, max }: Filter): Filter {
  return { kind, ...(min !== undefined && { min }), ...(max !== undefined && { max }) }
}

/** The same screen for another market. Company sizes are left out, as the currency differs. */
export const forOtherMarket = (screen: Screen): Screen => ({
  ...screen,
  filters: screen.filters.filter(({ kind }) => kind !== 'marketCap'),
})

export const isSameScreen = (one: Screen, other: Screen, market: Market) => {
  const key = ({ type, groups, filters }: Screen) =>
    JSON.stringify(
      toSearch(
        {
          type,
          groups: groups.toSorted(),
          filters: filters.toSorted((a, b) => a.kind.localeCompare(b.kind)),
        },
        market,
      ),
    )
  return key(one) === key(other)
}
