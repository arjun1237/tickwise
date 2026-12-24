import { createRouter, defaultStringifySearch } from '@tanstack/react-router'

import { routeTree } from '@/routeTree.gen'

export const router = createRouter({
  routeTree,
  defaultPreload: 'intent',
  scrollRestoration: true,
  // Keeps symbols readable in the address: /stocks/NSE:M&M
  pathParamsAllowedCharacters: [':', '&'],
  // The same for shared links: /compare?stocks=NSE:TCS,NSE:INFY
  stringifySearch: (search) =>
    defaultStringifySearch(search).replaceAll('%3A', ':').replaceAll('%2C', ','),
})

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
