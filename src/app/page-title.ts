import { pageTexts, type PagePath } from '@/lib/page-texts'

/** The browser tab's title, for a route's `head` option. */
export const pageTitle = (title: string) => () => ({ meta: [{ title: `${title} · Tickwise` }] })

/** The title and description of a page, for a route's `head` option. */
export const pageHead = (path: PagePath) => () => {
  const { title, description } = pageTexts[path]
  return { meta: [...pageTitle(title)().meta, { name: 'description', content: description }] }
}
