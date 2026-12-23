/** The browser tab's title, for a route's `head` option. */
export const pageTitle = (title: string) => () => ({ meta: [{ title: `${title} · Tickwise` }] })
