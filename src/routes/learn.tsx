import { createFileRoute, Link } from '@tanstack/react-router'

import { pageTitle } from '@/app/page-title'
import {
  LessonContents,
  Basics,
  ReadingCandles,
  Trends,
  Indicators,
  JudgingACompany,
  WaysToInvestLesson,
  Signals,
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
      intro="The basics of stocks, funds and charts, from the beginning. All prices and companies in the examples are made up."
      wide
    >
      <div className="grid grid-cols-1 gap-8 xl:grid-cols-[15rem_minmax(0,1fr)] xl:items-start xl:gap-12">
        <LessonContents />
        {/* Drawings use the full width, and text keeps a readable line length */}
        <div className="grid grid-cols-1 gap-8 [&_section>p]:max-w-3xl [&_section>ul]:max-w-3xl">
          <Basics />
          <ReadingCandles />
          <Trends />
          <Indicators />
          <JudgingACompany />
          <WaysToInvestLesson />
          <Signals />
          <Risk />
          <p className="text-sm text-muted-foreground">
            These lessons explain how things work. They aren&apos;t investment advice: see the{' '}
            <Link to="/disclaimer">disclaimer</Link>. For single words, use the{' '}
            <Link to="/glossary">glossary</Link>.
          </p>
        </div>
      </div>
    </InfoPage>
  )
}
