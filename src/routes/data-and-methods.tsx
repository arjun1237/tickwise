import { createFileRoute, Link } from '@tanstack/react-router'

import { Definitions, InfoPage, InfoSection } from '@/ui-lib/common/info-page'
import { pageTitle } from '@/app/page-title'

export const Route = createFileRoute('/data-and-methods')({
  head: pageTitle('Data and methods'),
  component: DataAndMethods,
})

// Describes lib/market/overview, lib/valuation/ratios and lib/indicators: keep them in step
function DataAndMethods() {
  return (
    <InfoPage
      title="Data and methods"
      intro="Where the figures come from, and how Tickwise works them out."
    >
      <InfoSection title="The data is simulated">
        <p>
          Tickwise doesn&apos;t use market data yet. Company names and symbols are real. Prices,
          volumes, company accounts, dividends and shareholdings are invented by a simulator that
          runs in your browser. Don&apos;t use them for any decision about money.
        </p>
        <ul>
          <li>It covers 30 Indian and 30 US stocks, and three main indices for each market.</li>
          <li>
            Prices start from a rough level for each stock and then move at random, during the real
            trading hours of NSE and NYSE. Price history starts in 2016.
          </li>
          <li>
            Accounts are made to fit the simulated price, so the ratios look believable but say
            nothing about the real company.
          </li>
          <li>Share counts are rough figures, so market caps are too.</li>
        </ul>
      </InfoSection>
      <InfoSection title="Market overview">
        <Definitions
          items={[
            ["Today's change", 'The latest price compared with the previous close.'],
            [
              'Market mood',
              'The average of three equal parts: the share of stocks that are up, the average move (from −2% for the weakest to +2% for the strongest), and how close prices are to their high of the day.',
            ],
            [
              'Sector change',
              'The average move of its stocks, in which bigger companies count for more.',
            ],
          ]}
        />
      </InfoSection>
      <InfoSection title="Company ratios">
        <p>
          Ratios use the latest full financial year, not the last four quarters. Those with a price
          in them follow the live price.
        </p>
        <Definitions
          items={[
            ['P/E ratio', 'Price ÷ earnings per share. Left out when the company made a loss.'],
            ['Market cap', 'Price × number of shares.'],
            ['ROE', "Net profit ÷ shareholders' equity at the end of the year."],
            [
              'Debt / Equity',
              "Total debt ÷ shareholders' equity. Left out for financial companies, which borrow as part of their business.",
            ],
            [
              'EPS growth',
              'Average yearly growth over the last three years. Left out if either end was a loss.',
            ],
            ['Dividend yield', "The year's dividend per share ÷ price."],
            [
              '5-year average',
              "The average of the last five financial years. For P/E, it uses each year's closing price. Within 3% of it counts as near.",
            ],
            [
              'Sector figure',
              'The median of the companies in that sector and market that Tickwise covers, including the company itself. Needs at least three.',
            ],
          ]}
        />
      </InfoSection>
      <InfoSection title="Chart indicators">
        <p>
          The settings are fixed for now. Indicators use the real candles, also when the chart shows
          Heikin-Ashi.
        </p>
        <Definitions
          items={[
            ['EMA 20 and 50', 'Exponential averages of the closing price over 20 and 50 candles.'],
            ['SMA 200', 'Simple average of the closing price over 200 candles.'],
            [
              'Bollinger Bands',
              '20-candle simple average, with lines 2 standard deviations above and below.',
            ],
            [
              'VWAP',
              'Average of high, low and close, weighted by volume. Starts again each trading day, and is only available up to 1H.',
            ],
            ['Supertrend', '10-candle ATR with a multiplier of 3.'],
            ['RSI', "14 candles, with Wilder's smoothing."],
            ['MACD', '12 and 26-candle exponential averages, with a 9-candle signal line.'],
            ['ATR', "14 candles, with Wilder's smoothing."],
          ]}
        />
      </InfoSection>
      <InfoSection title="Signals">
        <p>
          Tickwise doesn&apos;t show buy signals yet. When it does, this page will explain how they
          are tested on past prices. See also the <Link to="/disclaimer">disclaimer</Link>.
        </p>
      </InfoSection>
    </InfoPage>
  )
}
