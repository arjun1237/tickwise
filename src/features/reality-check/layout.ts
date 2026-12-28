import type { Level } from '@/stores/preferences'

// Shared by the checks and their skeletons, so both take up the same space

export const fomoHeight: Record<Level, string> = {
  beginner: 'min-h-[19rem]',
  pro: 'min-h-[12rem]',
}
export const riskHeight: Record<Level, string> = {
  beginner: 'min-h-[27rem]',
  pro: 'min-h-[23rem]',
}

/** What a page is about, for sentences such as "on this stock". */
export type Noun = 'stock' | 'ETF' | 'REIT' | 'InvIT'
