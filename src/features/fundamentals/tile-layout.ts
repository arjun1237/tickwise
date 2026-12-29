// Shared by the tiles and their skeleton, so both take up the same space

export const tileGrid = 'grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6'

/** Room for the longest text. In rem, because spacing is tighter on pages but text isn't smaller. */
export const tileHeight = 'min-h-[7rem]'

/** The line under the tiles. Has room for two lines on phones, where it wraps. */
export const sectorNote = 'min-h-[2rem] text-xs text-muted-foreground sm:min-h-[1rem]'
