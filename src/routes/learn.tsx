import { createFileRoute, Link } from '@tanstack/react-router'

import { pageTitle } from '@/app/page-title'
import { Basics, ReadingCandles, Trends, Indicators, JudgingACompany, Risk } from '@/features/learn'
import { InfoPage } from '@/ui-lib/common/info-page'

export const Route = createFileRoute('/learn')({
  head: pageTitle('Learn'),
  component: Learn,
})

const lessons = [
  { id: 'basics', title: 'Shares, prices and markets' },
  { id: 'candles', title: 'Reading a price chart' },
  { id: 'trends', title: 'Trends, support and resistance' },
  { id: 'indicators', title: 'What indicators can and can’t tell you' },
  { id: 'company', title: 'Judging a company' },
  { id: 'risk', title: 'Risk, and why the past doesn’t repeat' },
]

function Learn() {
  return (
    <InfoPage
      title="Learn"
      intro="The basics of stocks and charts, from the beginning. All prices and companies in the examples are made up."
    >
      <nav aria-label="Lessons" className="rounded-xl border bg-card p-4">
        <ol className="grid list-decimal gap-1.5 pl-5 sm:grid-cols-2 sm:gap-x-10">
          {lessons.map(({ id, title }) => (
            <li key={id}>
              <Link to="/learn" hash={id}>
                {title}
              </Link>
            </li>
          ))}
        </ol>
      </nav>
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
