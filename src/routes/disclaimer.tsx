import { createFileRoute, Link } from '@tanstack/react-router'

import { InfoPage, InfoSection } from '@/ui-lib/common/info-page'
import { pageTitle } from '@/app/page-title'

export const Route = createFileRoute('/disclaimer')({
  head: pageTitle('Disclaimer'),
  component: Disclaimer,
})

function Disclaimer() {
  return (
    <InfoPage
      title="Disclaimer"
      intro="Tickwise is for information and learning. It doesn't tell you what to buy or sell."
    >
      <InfoSection title="The figures are not real">
        <p>
          Tickwise currently runs on simulated data. Company names and symbols are real, but the
          prices, accounts and other figures are invented and say nothing about those companies.
          Don&apos;t base any decision about money on them.{' '}
          <Link to="/data-and-methods">More about the data</Link>
        </p>
      </InfoSection>
      <InfoSection title="Not investment advice">
        <p>
          Nothing here is a recommendation to buy, sell or hold anything. Tickwise doesn&apos;t know
          your goals, your finances or how much risk you can take. It isn&apos;t registered as an
          investment adviser or research analyst with SEBI in India or the SEC in the US. Before you
          invest, do your own research or ask a registered adviser.
        </p>
      </InfoSection>
      <InfoSection title="The past doesn't predict the future">
        <p>
          Indicators, ratios and signals describe what has already happened. Something that worked
          before can stop working at any time.
        </p>
      </InfoSection>
      <InfoSection title="Investing is risky">
        <p>Prices can fall as well as rise, and you can lose some or all of your money.</p>
      </InfoSection>
      <InfoSection title="Mistakes happen">
        <p>
          Calculations can contain errors, and pages can be out of date or unavailable. Check
          anything important with another source.
        </p>
      </InfoSection>
      <InfoSection title="No connection with the companies shown">
        <p>
          Tickwise isn&apos;t connected with or endorsed by the companies, exchanges or index
          providers it names. Their names belong to their owners.
        </p>
      </InfoSection>
    </InfoPage>
  )
}
