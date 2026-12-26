import type { Level } from '@/stores/preferences'

// Shared by the buy zone and its skeleton, so both take up the same space

/** Room for the longest state. In rem, because Pro mode shrinks spacing but not text. */
export const panelHeight: Record<Level, string> = {
  beginner: 'min-h-[32.25rem]',
  pro: 'min-h-[23.25rem]',
}

export const tileRow = 'grid grid-cols-3 gap-2'
export const tileSize = 'min-h-[4.75rem]'

/** Where the link of the buy zone leads */
export const RECEIPT_SECTION = 'signal-receipt'

/** The receipt: a summary beside the past trades, or above them on narrower screens. */
export const receiptGrid = 'grid grid-cols-1 gap-6 p-4 text-sm lg:grid-cols-2'
export const receiptTiles = 'grid grid-cols-2 gap-2 sm:grid-cols-4'
/** Past trades shown at first. */
export const FIRST_TRADES = 8
export const TRADE_ROW = '2.75rem'
