import { createFileRoute, Link } from '@tanstack/react-router'

import { Definitions, InfoPage, InfoSection } from '@/ui-lib/common/info-page'
import { pageTitle } from '@/app/page-title'

export const Route = createFileRoute('/glossary')({
  head: pageTitle('Glossary'),
  component: Glossary,
})

function Glossary() {
  return (
    <InfoPage title="Glossary" intro="The terms you meet in Tickwise, in plain words.">
      <InfoSection title="Market">
        <Definitions
          items={[
            [
              'Index',
              'A figure that follows a group of stocks together, such as the NIFTY 50 or the S&P 500.',
            ],
            [
              'Sector',
              'Companies in the same line of business, such as Technology or Energy. Compare a company with its own sector first.',
            ],
            [
              'Previous close',
              "The last price of the trading day before. Today's change is measured from it.",
            ],
            ['52-week range', 'The lowest and highest price of the last year.'],
            ['Volume', 'How many shares were traded in a period.'],
            [
              'Market mood',
              "Our own score from 0 to 100 for how strong today is. It describes today and doesn't predict tomorrow.",
            ],
          ]}
        />
      </InfoSection>
      <InfoSection title="Company">
        <Definitions
          items={[
            ['Market cap', "What all of a company's shares are worth together."],
            [
              'EPS',
              "Earnings per share: the company's yearly profit divided by its number of shares.",
            ],
            [
              'P/E ratio',
              'Price divided by earnings per share. At a P/E of 20, you pay 20 for every 1 of yearly profit. A high P/E often means investors expect growth, and a low one that they expect problems.',
            ],
            [
              'ROE',
              "Return on equity: yearly profit as a share of the shareholders' money in the company. A lot of debt can push it up.",
            ],
            [
              'Debt / Equity',
              "What the company has borrowed compared with the shareholders' money in it. Below 1, it has borrowed less than that. Normal levels differ a lot between sectors.",
            ],
            ['Net margin', 'The share of its sales that a company keeps as profit.'],
            [
              'Dividend yield',
              'Cash paid to shareholders in a year, as a share of the price. It also rises when the price falls, so a high yield can be a warning.',
            ],
            [
              'Median',
              "The middle value of a group. One extreme company can't distort it, unlike an average.",
            ],
            ['Promoters', 'In India, the founders or the group that controls a company.'],
            [
              'Institutions',
              'Professional investors such as mutual funds, pension funds and insurers.',
            ],
            [
              'Crore and lakh',
              'Indian units: a lakh is 100,000 and a crore is 10 million, or 100 lakh.',
            ],
          ]}
        />
      </InfoSection>
      <InfoSection title="Chart">
        <Definitions
          items={[
            [
              'Candle',
              'The price over one period. The thick part runs from the first to the last price, and the thin lines reach the highest and lowest.',
            ],
            [
              'Heikin-Ashi',
              'Candles that are averaged with the one before, which makes trends easier to see. Their prices were never traded.',
            ],
            ['Timeframe', 'How long each candle covers, from one minute (1m) to one month (1M).'],
            ['Trend', 'The general direction of the price, up or down, behind the small moves.'],
            ['Momentum', 'How fast the price is moving in one direction.'],
          ]}
        />
      </InfoSection>
      <InfoSection title="Indicators">
        <p>
          Indicators are worked out from past prices and volume. They can make a chart easier to
          read, but they often give false signals.
        </p>
        <Definitions
          items={[
            [
              'SMA and EMA',
              'Moving averages: the average price of the last candles, drawn as a line. The simple one (SMA) counts every candle equally. The exponential one (EMA) gives recent candles more weight, so it reacts faster.',
            ],
            [
              'Bollinger Bands',
              'Lines above and below a moving average. They move apart when the price swings more and closer together when it is calm.',
            ],
            [
              'VWAP',
              "Volume-weighted average price: the average price of the day's trades so far, in which bigger trades count for more.",
            ],
            [
              'Supertrend',
              'A line that stays below the price in an uptrend and above it in a downtrend. It changes sides when a candle closes beyond it.',
            ],
            [
              'RSI',
              'Relative strength index, from 0 to 100. Above 70 the price has risen fast, and below 30 it has fallen fast. It can stay there for a long time in a strong trend.',
            ],
            [
              'MACD',
              'The gap between a fast and a slow moving average, with an average of that gap as a second line. A widening gap means growing momentum.',
            ],
            [
              'ATR',
              'Average true range: how far the price usually moves in one candle, in either direction.',
            ],
          ]}
        />
        <p>
          <Link to="/data-and-methods">Data and methods</Link> has the exact settings.
        </p>
      </InfoSection>
    </InfoPage>
  )
}
