export const colour = { up: 'text-up', down: 'text-down', flat: 'text-muted-foreground' }
export const arrow = { up: '▲ ', down: '▼ ', flat: '' }

/**
 * Where the parts of the header go, shared with its skeleton. On wide screens the name and price
 * are on the left, the ranges and actions on the right. On narrow ones they follow each other.
 */
export const layout = {
  header:
    'grid grid-cols-1 gap-x-6 gap-y-3 pt-2 lg:grid-cols-[1fr_30rem] lg:items-end xl:grid-cols-[1fr_35rem]',
  identity: 'grid justify-items-start gap-2',
  price: 'flex flex-wrap items-baseline gap-x-3.5 gap-y-1 lg:col-start-1 lg:row-start-2',
  ranges: 'grid gap-x-5 gap-y-3 sm:grid-cols-2 lg:col-start-2 lg:row-start-1',
  actions: 'flex flex-wrap gap-2 lg:col-start-2 lg:row-start-2',
}
