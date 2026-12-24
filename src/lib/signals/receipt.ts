import type { Trade } from './trades'

/** Below this, chance decides too much for a win rate to mean anything. */
export const MIN_TRADES = 30

/** 95 of 100 such ranges hold the true value. */
const Z = 1.96

export interface Results {
  count: number
  wins: number
  /** Average gain or loss after costs, as a ratio. */
  average: number
}

export interface Receipt extends Results {
  /** Null with fewer than `MIN_TRADES` trades. */
  winRate: number | null
  /** The win rates that would fit these trades equally well. Shows how sure the win rate is. */
  winRange: { low: number; high: number } | null
  best: number
  /** Negative if any trade lost. */
  worst: number
  /** The same exits and costs without waiting for the signal. */
  anyTime: Results
  /**
   * Whether the signal's average differs from buying at any time by more than chance explains.
   */
  verdict: 'better' | 'similar' | 'worse' | 'too-few'
}

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0)

function summarise(results: number[]): Results {
  const count = results.length
  return {
    count,
    wins: results.filter((result) => result > 0).length,
    average: count === 0 ? 0 : sum(results) / count,
  }
}

/** Wilson's range for a share, which also holds near 0% and 100%. */
export function likelyRange(wins: number, count: number) {
  const share = wins / count
  const scale = 1 + Z ** 2 / count
  const middle = (share + Z ** 2 / (2 * count)) / scale
  const margin = (Z * Math.sqrt((share * (1 - share)) / count + Z ** 2 / (4 * count ** 2))) / scale
  return { low: Math.max(0, middle - margin), high: Math.min(1, middle + margin) }
}

function judge(results: number[], average: number, usual: number): Receipt['verdict'] {
  const variance =
    sum(results.map((result) => (result - average) ** 2)) / Math.max(1, results.length - 1)
  const margin = Z * Math.sqrt(variance / results.length)
  if (average > usual + margin) return 'better'
  return average < usual - margin ? 'worse' : 'similar'
}

/** What a signal did in the past. Null if it never led to a finished trade. */
export function makeReceipt(trades: Trade[], anyTimeResults: number[]): Receipt | null {
  if (trades.length === 0) return null
  const results = trades.map(({ result }) => result)
  const summary = summarise(results)
  const anyTime = summarise(anyTimeResults)
  const isEnough = summary.count >= MIN_TRADES
  return {
    ...summary,
    winRate: isEnough ? summary.wins / summary.count : null,
    winRange: isEnough ? likelyRange(summary.wins, summary.count) : null,
    best: Math.max(...results),
    worst: Math.min(...results),
    anyTime,
    verdict: isEnough ? judge(results, summary.average, anyTime.average) : 'too-few',
  }
}

export interface MarketReceipt extends Results {
  /** Stocks with at least one finished trade. */
  stocks: number
  winRate: number
  worst: number
  /** What buying at any time would have done with the same mix of stocks. */
  anyTime: { winRate: number; average: number }
}

/**
 * The trades of many stocks together. Buying at any time counts for each stock as often as its
 * signal traded, so that the two differ in timing and not in which stocks they hold.
 *
 * Has no verdict and no likely range: stocks rise and fall together, so these trades say less
 * than the same number of independent ones.
 */
export function combineReceipts(receipts: (Receipt | null)[]): MarketReceipt | null {
  const all = receipts.filter((receipt) => receipt !== null)
  if (all.length === 0) return null
  const count = sum(all.map((receipt) => receipt.count))
  const wins = sum(all.map((receipt) => receipt.wins))
  /** Average over the trades, from one value for each stock */
  const perTrade = (valueOf: (receipt: Receipt) => number) =>
    sum(all.map((receipt) => receipt.count * valueOf(receipt))) / count
  return {
    count,
    wins,
    average: perTrade(({ average }) => average),
    stocks: all.length,
    winRate: wins / count,
    worst: Math.min(...all.map(({ worst }) => worst)),
    anyTime: {
      winRate: perTrade(({ anyTime }) => anyTime.wins / Math.max(1, anyTime.count)),
      average: perTrade(({ anyTime }) => anyTime.average),
    },
  }
}
