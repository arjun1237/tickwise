// Shared by the round and its skeleton, so both take up the same space

/** In pixels, with the time axis */
export const CHART_HEIGHT = 360

export const roundLayout =
  'grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-stretch'

/** Room for the call and for the result, so the page doesn't jump at the reveal */
export const sideHeight = 'min-h-[25rem]'

export const cluesLayout = 'grid grid-cols-2 gap-2 lg:grid-cols-4'
