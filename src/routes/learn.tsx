import { createFileRoute, Link } from '@tanstack/react-router'

import { pageTitle } from '@/app/page-title'
import {
  LessonContents,
  Basics,
  ReadingCandles,
  Trends,
  Indicators,
  JudgingACompany,
  Risk,
} from '@/features/learn'
import { InfoPage } from '@/ui-lib/common/info-page'

export const Route = createFileRoute('/learn')({
  head: pageTitle('Learn'),
  component: Learn,
})

function Learn() {
  return (
    <InfoPage
      title="Learn"
      intro="The basics of stocks and charts, from the beginning. All prices and companies in the examples are made up."
    >
      <LessonContents />
      <Basics />
      <ReadingCandles />
      <Trends />
      <Indicators />
      <JudgingACompany />
      <Risk />
      <p className="text-sm text-muted-foreground">
        These lessons explain how things work. They aren&apos;t investment advice: see the{' '}
        <Link to="/disclaimer">disclaimer</Link>. For single words, use the{' '}
        <Link to="/glossary">glossary</Link>.
      </p>
    </InfoPage>
  )
}
