import type { Level } from '@/stores/preferences'

// Shared by the section and its skeleton, so both take up the same space

export const columns = 'grid grid-cols-1 gap-6 lg:grid-cols-2'
export const answerHeight = 'min-h-[8.1rem] sm:min-h-[7.5rem]'
export const peersHeight = 'min-h-[4.5rem]'

/** Measured for the skeleton. A financial company has one more paragraph. */
export const skeletonHeights: Record<Level, { controls: string; outcome: string }> = {
  beginner: { controls: 'h-[38.5rem] sm:h-[27.75rem]', outcome: 'h-[32rem] sm:h-[27.75rem]' },
  pro: { controls: 'h-[26.75rem] sm:h-[23.75rem]', outcome: 'h-[29.5rem] sm:h-[23.75rem]' },
}
export const comparisonHeight = 'h-[9.6rem] sm:h-[7.5rem]'
