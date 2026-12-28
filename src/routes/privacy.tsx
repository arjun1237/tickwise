import { createFileRoute } from '@tanstack/react-router'

import { Definitions, InfoPage, InfoSection } from '@/ui-lib/common/info-page'
import { pageTitle } from '@/app/page-title'

export const Route = createFileRoute('/privacy')({
  head: pageTitle('Privacy'),
  component: Privacy,
})

// Has to stay true: update it with anything new that is stored or sent
function Privacy() {
  return (
    <InfoPage
      title="Privacy"
      intro="There are no accounts, ads or trackers. What you save stays in your browser."
    >
      <InfoSection title="What is saved in your browser">
        <Definitions
          items={[
            { name: 'Preferences', meaning: 'Your theme, market, and Beginner or Pro.' },
            {
              name: 'Watchlist',
              meaning:
                'The stocks, ETFs, REITs, InvITs and indices you starred, when and at what price you added them, and the reasons you wrote.',
            },
            {
              name: 'Last visit',
              meaning:
                'When you last opened the watchlist and the prices then, to show what changed since.',
            },
            {
              name: 'Chart',
              meaning:
                'Your choice of Day, Month or Year, the timeframe, chart type and indicators you used last for each, whether the chart marks events, and the layouts you saved. Also the colour you last drew with, but not the drawings.',
            },
            {
              name: 'Risk check',
              meaning:
                'The amount to invest and the most you can accept to lose, one pair for each market.',
            },
            {
              name: 'What-if valuation',
              meaning:
                'The yearly return you want, one for each market, and how many years you look ahead. The growth and P/E you try for a stock aren’t saved.',
            },
            {
              name: 'Time Machine',
              meaning:
                'Your calls on mystery stocks: the stock, the date, which way, how sure you were and what happened. “Start over” deletes them. Also the chart type and indicators you used last. Drawings aren’t saved.',
            },
            {
              name: 'Theses',
              meaning:
                'The stock, ETF, REIT or InvIT, whether you own or want it, your reason and conditions, the date and price when you wrote it, which breaks you marked as seen, and what you changed since. Deleting a thesis deletes all of this.',
            },
            {
              name: 'Alerts',
              meaning:
                'The stock, ETF, REIT, InvIT or index, the price or move you wait for, your note, when and at what price you set it, and when it was reached and seen. Deleting an alert deletes all of this. Also whether you turned notifications on.',
            },
            {
              name: 'Screens',
              meaning:
                'The name, market and filters of each screen you saved, when you saved it, and which stocks matched when you last marked it as seen. Deleting a screen deletes all of this.',
            },
            { name: 'Simulator', meaning: 'Technical data that the simulated prices need to run.' },
            {
              name: 'Scroll position',
              meaning:
                'Where you were on a page, for when you go back. Cleared when you close the tab.',
            },
          ]}
        />
        <p>Tickwise doesn&apos;t send any of this anywhere, and it doesn&apos;t use cookies.</p>
      </InfoSection>
      <InfoSection title="How to delete it">
        <p>
          Clear the data for this site in your browser&apos;s settings. This also deletes your
          watchlist, layouts, practice calls, theses, alerts and screens, and there is no copy to
          restore them from.
        </p>
      </InfoSection>
      <InfoSection title="What is sent">
        <ul>
          <li>
            Opening Tickwise loads its files from the server that hosts it. As with any website,
            that server receives technical details such as your IP address, browser and the address
            of the page you opened. The address of a comparison or a screen holds what you chose.
          </li>
          <li>
            Prices and company figures are made in your browser, so your searches and the stocks you
            look at aren&apos;t sent to a data provider.
          </li>
          <li>
            Alerts are checked in your browser too. If you turn notifications on, your browser hands
            them to your computer, which may keep them in its list of notifications. They show the
            company, the price or move that was reached, and your note.
          </li>
          <li>
            The market clock reads the time and time zone of your device. They aren&apos;t saved or
            sent.
          </li>
          <li>
            The links to real news and official filings on the page of a stock, a fund or an index
            lead to Google News, NSE or the SEC. If you follow one, that site learns what you looked
            up, and its own privacy policy applies. Nothing is sent before that.
          </li>
          <li>
            The logo on the price chart links to TradingView, which makes the chart software.
            TradingView&apos;s own privacy policy applies if you follow it.
          </li>
        </ul>
      </InfoSection>
      <InfoSection title="If this changes">
        <p>
          Accounts or real market data would change what is stored and sent. We will update this
          page before that happens.
        </p>
        <p className="text-sm text-muted-foreground">Last updated 27 December 2026</p>
      </InfoSection>
    </InfoPage>
  )
}
