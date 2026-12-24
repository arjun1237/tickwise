import type { Level } from '@/stores/preferences'

// Shared by the buy zone and its skeleton, so both take up the same space

/** Room for the longest state. In rem, because Pro mode shrinks spacing but not text. */
export const panelHeight: Record<Level, string> = {
  beginner: 'min-h-[30rem]',
  pro: 'min-h-[21rem]',
}

export const tileRow = 'grid grid-cols-3 gap-2'
export const tileSize = 'min-h-[4.75rem]'
