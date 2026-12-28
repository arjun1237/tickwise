import { createFileRoute, Link } from '@tanstack/react-router'

import { InfoPage, InfoSection } from '@/ui-lib/common/info-page'
import { pageTitle } from '@/app/page-title'

export const Route = createFileRoute('/about')({
  head: pageTitle('About'),
  component: About,
})

function About() {
  return (
    <InfoPage
      title="About Tickwise"
      intro="Tickwise brings price charts and company fundamentals together, for Indian and US stocks."
    >
      <InfoSection title="Why it exists">
        <p>
          Charts, company accounts and explanations are often spread over different tools, and many
          cover only one country. Tickwise puts them on one page, in words a beginner can follow,
          with the detail an experienced trader expects.
        </p>
      </InfoSection>
      <InfoSection title="What we stick to">
        <ul>
          <li>
            <strong>Show the working.</strong> <Link to="/data-and-methods">Data and methods</Link>{' '}
            explains how the figures are calculated.
          </li>
          <li>
            <strong>Evidence, not tips.</strong> Signals come with their past record, including the
            losses. They are never advice.
          </li>
          <li>
            <strong>Say what we don&apos;t know.</strong> When a ratio would mislead, we leave it
            out.
          </li>
        </ul>
      </InfoSection>
      <InfoSection title="Where it stands">
        <p>
          Tickwise is an early version that runs on <strong>simulated data</strong>. The market
          overview, stock pages with buy zones, their past record, what is known about a day’s move,
          a risk check, a what-if valuation and similar companies, pages for indices, ETFs, REITs
          and InvITs, the Screener, comparing up to five of a kind, the watchlist, alerts, the Time
          Machine, the Thesis Tracker and the clock with both markets’ hours work today. News is
          there with sample stories. Still to come:
        </p>
        <ul>
          <li>Real prices, company accounts and news stories.</li>
          <li>Alerts that reach you while Tickwise is closed.</li>
        </ul>
      </InfoSection>
    </InfoPage>
  )
}
