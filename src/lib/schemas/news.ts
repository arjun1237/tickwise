import { z } from 'zod'

import { symbolSchema } from './market-data'

/** A headline. The story itself stays on the site of its publisher. */
export const newsStorySchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  /** Who published it */
  source: z.string().min(1),
  // Shown as a link, so nothing but a web address may get through
  url: z.url({ protocol: /^https?$/ }),
  publishedAt: z.number(),
  /** Companies, indices and ETFs it is about. Empty for the whole market, or for gold. */
  symbols: z.array(symbolSchema),
  /** Made up to show how the page works, and not real news. */
  isSample: z.boolean(),
})

export type NewsStory = z.infer<typeof newsStorySchema>
