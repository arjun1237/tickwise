import { createFileRoute, Link } from '@tanstack/react-router'

import { pageTitle } from '@/app/page-title'
import {
  abbreviations,
  allTerms,
  otherAbbreviations,
  termGroups,
  type Abbreviation,
  type Term,
} from '@/lib/glossary'
import { Definitions, InfoPage, InfoSection } from '@/ui-lib/common/info-page'

export const Route = createFileRoute('/glossary')({
  head: pageTitle('Glossary'),
  component: Glossary,
})

const groupTitles: Record<Term['group'], string> = {
  market: 'Market',
  fund: 'ETFs, REITs and InvITs',
  company: 'Company',
  chart: 'Chart',
  indicator: 'Indicators',
  signal: 'Signals',
  screener: 'Screener',
  thesis: 'Theses and alerts',
  practice: 'Practice',
}

const abbreviationItems = (list: Abbreviation[]) =>
  list.map(({ short, full, note }) => ({ name: short, meaning: note ? `${full}. ${note}` : full }))

function Glossary() {
  return (
    <InfoPage
      title="Glossary"
      intro="The terms and abbreviations you meet in Tickwise, in plain words."
      wide
    >
      <p>
        New to stocks? Start with <Link to="/learn">Learn the basics</Link>, which explains the most
        important ones with drawings.
      </p>
      {termGroups.map((group) => (
        <InfoSection key={group} title={groupTitles[group]}>
          <Definitions twoColumns items={allTerms.filter((term) => term.group === group)} />
          {group === 'indicator' && (
            <p>
              <Link to="/data-and-methods" hash="chart-indicators">
                Data and methods
              </Link>{' '}
              has the exact settings.
            </p>
          )}
        </InfoSection>
      ))}
      <InfoSection title="Abbreviations in Tickwise">
        <Definitions twoColumns items={abbreviationItems(abbreviations)} />
      </InfoSection>
      <InfoSection title="Other common abbreviations">
        <p>Tickwise doesn&apos;t use these, but you will meet them in news and other apps.</p>
        <Definitions twoColumns items={abbreviationItems(otherAbbreviations)} />
      </InfoSection>
    </InfoPage>
  )
}
