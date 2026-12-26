import { sectorSchema, type Market } from '@/lib/schemas/market-data'

import { filterKinds, isEmptyScreen, type Filter, type Screen } from './filters'
import { limitToText, parseLimit } from './words'

/** A screen in the address of the page, to share it as a link. */
export interface ScreenSearch {
  /** A screen is about the stocks of one market. */
  market?: Market
  /** Such as `Technology,Health Care` */
  sectors?: string
  /** Such as `returnOnEquity:15..,priceToEarnings:..20`, with limits as the user types them */
  filters?: string
}

export function toSearch({ sectors, filters }: Screen, market: Market): ScreenSearch {
  if (isEmptyScreen({ sectors, filters })) return {}
  const write = (filter: Filter, limit: number | undefined) =>
    limit === undefined ? '' : limitToText(filter.kind, limit, market)
  return {
    market,
    sectors: sectors.join(',') || undefined,
    filters:
      filters
        .map(
          (filter) => `${filter.kind}:${write(filter, filter.min)}..${write(filter, filter.max)}`,
        )
        .join(',') || undefined,
  }
}

/** The screen in an address. Leaves out what can't be used, as links can be old or mistyped. */
export function fromSearch(sectors: unknown, filters: unknown, market: Market): Screen {
  const parts = (text: unknown) => (typeof text === 'string' ? text.split(',') : [])
  const chosen = parts(sectors)
  const read = parts(filters).flatMap((part): Filter[] => {
    const [, name, min = '', max = ''] = /^(\w+):(.*)\.\.(.*)$/.exec(part) ?? []
    const kind = filterKinds.find((option) => option === name)
    if (!kind) return []
    const limits = { min: parseLimit(kind, min, market), max: parseLimit(kind, max, market) }
    return limits.min === null || limits.max === null
      ? []
      : [withoutEmpty({ kind, min: limits.min, max: limits.max })]
  })
  return {
    sectors: sectorSchema.options.filter((sector) => chosen.includes(sector)),
    filters: read.filter(({ kind }, i) => read.findIndex((other) => other.kind === kind) === i),
  }
}

/** Drops limits that aren't there, so that equal filters look equal. */
function withoutEmpty({ kind, min, max }: Filter): Filter {
  return { kind, ...(min !== undefined && { min }), ...(max !== undefined && { max }) }
}

/** The same screen for another market. Company sizes are left out, as the currency differs. */
export const forOtherMarket = ({ sectors, filters }: Screen): Screen => ({
  sectors,
  filters: filters.filter(({ kind }) => kind !== 'marketCap'),
})

export const isSameScreen = (one: Screen, other: Screen, market: Market) => {
  const key = ({ sectors, filters }: Screen) => {
    const { sectors: chosen, filters: limits } = toSearch(
      {
        sectors: sectors.toSorted(),
        filters: filters.toSorted((a, b) => a.kind.localeCompare(b.kind)),
      },
      market,
    )
    return `${chosen}|${limits}`
  }
  return key(one) === key(other)
}
