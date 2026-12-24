// Shared by the performance section and its skeleton, so both take up the same space

/** In pixels, with the time axis */
export const CHART_HEIGHT = 340

export const performanceLayout =
  'grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start'

/** In rem, for the table rows and the heading above them */
export const ROW = 2.75
export const HEADING = 2.5

export const tableHeight = (count: number) => `${HEADING + count * ROW}rem`

/** Room for the longest text, which wraps on narrow screens */
export const summaryHeight = 'min-h-[7.5rem] sm:min-h-[4rem]'

/** The line about currencies, for stocks of both markets */
export const currencyNote = 'min-h-[2rem] text-xs text-muted-foreground sm:min-h-[1rem]'
