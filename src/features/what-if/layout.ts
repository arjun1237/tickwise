import type { Level } from '@/stores/preferences'

// Shared by the section and its skeleton, so both take up the same space

export const columns = 'grid grid-cols-1 gap-6 lg:grid-cols-2'

export const answerHeight = 'min-h-[7.5rem]'
/** The past and the other stocks. A financial company has one more paragraph. */
export const comparisonHeight = 'min-h-[9.4rem] sm:min-h-[8.8rem]'
export const peersHeight = 'min-h-[4.5rem]'
export const controlsHeight: Record<Level, string> = {
  beginner: 'min-h-[37rem] sm:min-h-[28rem]',
  pro: 'min-h-[28rem] sm:min-h-[24rem]',
}
