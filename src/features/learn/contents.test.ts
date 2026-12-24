import { expect, it } from 'vitest'

import { allTerms } from '@/lib/glossary'

import { lessons } from './contents'

const anchors = lessons.flatMap(({ id, topics }) => [id, ...topics.map((topic) => topic.id)])

it('has a different anchor for every lesson and topic', () => {
  expect(new Set(anchors).size).toBe(anchors.length)
})

it('has every place that a term links to', () => {
  const missing = allTerms.filter(({ lesson }) => lesson && !anchors.includes(lesson))
  expect(missing).toEqual([])
})
