import type { EtfProfile } from '@/lib/schemas/market-data'

type Holdings = Pick<EtfProfile, 'tracks' | 'companies' | 'gold'>

/** A company that two funds hold. */
export interface SharedCompany {
  symbol: string
  /** Part of each fund, from 0 to 1 */
  weights: [number, number]
}

export type Overlap =
  /** Both copy the same index, so the companies are the same, covered or not. */
  | { kind: 'sameIndex' }
  | { kind: 'bothGold' }
  /** One holds only gold and the other only companies. */
  | { kind: 'nothing' }
  /** Tickwise doesn't know what one of them holds. */
  | { kind: 'unknown' }
  | {
      kind: 'companies'
      /** Part of the money that is in the same companies, counting the covered ones */
      atLeast: number
      /** The same if the companies that aren't covered were shared as far as possible */
      atMost: number
      /** The ones that count the most for the overlap first */
      shared: SharedCompany[]
      /** Covered companies that only one of them holds, in the order of the funds */
      only: [{ symbol: string; weight: number }[], { symbol: string; weight: number }[]]
    }

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0)

const followSame = ({ tracks: a }: Holdings, { tracks: b }: Holdings) =>
  // Not every index has a symbol
  a.symbol || b.symbol ? a.symbol === b.symbol : a.name === b.name

const isGold = ({ companies, gold }: Holdings) => gold !== null && companies === null
const isCompanies = ({ companies, gold }: Holdings) => companies !== null && gold === null

/**
 * How much of the money in two funds is in the same companies. For each company that is the
 * smaller of its two weights, so the order of the funds doesn't matter.
 */
export function overlapOf(a: Holdings, b: Holdings): Overlap {
  if (isGold(a) && isGold(b)) return { kind: 'bothGold' }
  if ((isGold(a) && isCompanies(b)) || (isCompanies(a) && isGold(b))) return { kind: 'nothing' }
  if (followSame(a, b)) return { kind: 'sameIndex' }
  if (!a.companies || !b.companies) return { kind: 'unknown' }

  const [first, second] = [a.companies.companies, b.companies.companies]
  const inFirst = new Map(first.map(({ symbol, weight }) => [symbol, weight]))
  const inSecond = new Map(second.map(({ symbol, weight }) => [symbol, weight]))
  const shared = first
    .flatMap(({ symbol, weight }): SharedCompany[] => {
      const other = inSecond.get(symbol)
      return other === undefined ? [] : [{ symbol, weights: [weight, other] }]
    })
    .sort((x, y) => Math.min(...y.weights) - Math.min(...x.weights))
  const atLeast = Math.min(1, sum(shared.map(({ weights }) => Math.min(...weights))))
  // A covered company that isn't listed isn't in the fund, so only the rest is open
  const rest = [first, second].map((list) => 1 - sum(list.map(({ weight }) => weight)))
  return {
    kind: 'companies',
    atLeast,
    atMost: Math.min(1, atLeast + Math.max(0, Math.min(...rest))),
    shared,
    only: [
      first.filter(({ symbol }) => !inSecond.has(symbol)),
      second.filter(({ symbol }) => !inFirst.has(symbol)),
    ],
  }
}

/** Every pair of a few funds, in their order. */
export const pairsOf = <Item>(items: Item[]) =>
  items.flatMap((a, i) => items.slice(i + 1).map((b): [Item, Item] => [a, b]))
