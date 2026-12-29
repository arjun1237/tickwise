import { createFileRoute, Link } from '@tanstack/react-router'

import {
  ClosedInfoSection,
  ClosedInfoSections,
  Definitions,
  InfoPage,
  InfoSection,
} from '@/ui-lib/common/info-page'
import { pageTitle } from '@/app/page-title'

export const Route = createFileRoute('/data-and-methods')({
  head: pageTitle('Data and methods'),
  component: DataAndMethods,
})

// Describes lib/market (overview, performance, day-events, hours), lib/alerts, lib/practice, lib/screener, lib/thesis, lib/valuation, lib/indicators, lib/signals and the default
// setups in lib/schemas/chart: keep them in step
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
          <li>
            It covers 30 Indian and 30 US stocks, three main indices for each market, seven ETFs for
            each, five Indian REITs, three InvITs and eight US REITs.
          </li>
          <li>
            Prices start from a rough level for each stock and then move at random, during the real
            trading hours of NSE and NYSE. Price history starts in 2016.
          </li>
          <li>
            Accounts are made to fit the simulated price, so the ratios look believable but say
            nothing about the real company.
          </li>
          <li>
            News stories are samples. Their headlines are about things that our lessons explain, and
            never claim that something happened at a company, an index or a fund.
          </li>
          <li>Share counts are rough figures, so market caps are too.</li>
          <li>
            Who is in an index is real, as of December 2026. The weights are rough, and so is the
            number of companies in the Nasdaq Composite. An index moves as its companies do. Those
            that Tickwise doesn&apos;t cover are simulated together, as one block.
          </li>
          <li>
            What an ETF follows, who runs it and its yearly fee are real, as of the date beside the
            fee. Its price moves like its index or like a simulated price of gold, minus the fee.
            Real funds can also differ a little from what they follow, and US funds pay out
            dividends. Tickwise doesn&apos;t simulate either.
          </li>
          <li>
            What a REIT or an InvIT owns and how much of it is let are real, looked up in December
            2026. The amounts it pays out are invented. How they are split starts from the last
            split that the trust had published by then, and changes a little from there. Prices go
            back to 2016 even for trusts that were listed later, but payouts don&apos;t.
          </li>
        </ul>
      </InfoSection>
      <ClosedInfoSections>
        <ClosedInfoSection id="market-overview" title="Market overview">
          <Definitions
            items={[
              {
                name: "Today's change",
                meaning: 'The latest price compared with the previous close.',
              },
              {
                name: 'Day and 52-week range',
                meaning:
                  'The change beside the day range is measured from the opening price, and the one beside the 52-week range from the close a year ago.',
              },
              {
                name: 'What moved an index',
                meaning:
                  'The weight of a company at the previous close × its change today × the previous close of the index. That gives its index points. What the covered companies don’t explain is shown as the part of all the others. Prices arrive a few seconds apart, so that part can jump a little.',
              },
              {
                name: 'What an ETF costs',
                meaning:
                  'The amount × (1 + growth) ^ years, minus the same with the fee taken off each year. So it counts the fee and the growth that this money would have had. The growth is your own assumption, and the fee stays the same. Broker charges and taxes aren’t included.',
              },
              {
                name: 'What is inside an ETF',
                meaning:
                  'The weights of its index at the previous close. Sectors add up the companies that Tickwise covers, and the rest is shown as not covered. The price of gold beside a gold ETF is the price of a unit ÷ the gold it stands for, which is a rounded figure.',
              },
              {
                name: 'What a trust pays',
                meaning:
                  'The payouts of the last twelve months ÷ the latest price. The figure without your own money leaves out the part of the newest known split that counts as a return of capital: that of the last twelve months in India, and of the last year with a published split in the US. Before tax. Years end in March in India and in December in the US, and a payout counts for the year of its ex-date.',
              },
              {
                name: 'Market mood',
                meaning:
                  'The average of three equal parts: the share of stocks that are up, the average move (from −2% for the weakest to +2% for the strongest), and how close prices are to their high of the day.',
              },
              {
                name: 'Day Story',
                meaning:
                  'The line is the average move of all stocks shown, in which bigger companies count for more, so it differs a little from the index. A new chapter starts when the line turns by at least 20% of its range that day, and by 0.1 percentage points or more. A day has at most five chapters after the opening. A company counts by its move in that chapter times its share of the total value.',
              },
              {
                name: 'Market bubbles',
                meaning:
                  "The area follows the company's value at the previous close, except that the smallest bubbles are drawn larger so that they can be tapped. All of them shrink together when it gets crowded. The scale fits the biggest move of the day, up to 5%. Stocks that moved more are at the edge. Narrow screens show the 15 most valuable companies only.",
              },
              {
                name: 'Sector change',
                meaning:
                  'The average move of its stocks, in which bigger companies count for more.',
              },
              {
                name: 'Unusual move',
                meaning:
                  'From twice the standard deviation of the 60 daily moves before today. "Biggest rise in 4 months" means that no day since then rose as much, from close to close. It looks back one year. When at least 20% of the stocks have an unusual move, the page says that much of the market is moving.',
              },
              {
                name: 'How sectors have done',
                meaning:
                  'What the companies of a sector are worth now, compared with the last close at least 7, 30 or 365 days ago, at the same number of shares. Dividends are left out. In words, a month within ±1% and a year within ±3% count as little changed.',
              },
              {
                name: 'Near the 52-week high or low',
                meaning:
                  'Within 2% of the highest or lowest price of the last 365 days, today included. "New high today" stays when the price has fallen back a little since.',
              },
            ]}
          />
        </ClosedInfoSection>
        <ClosedInfoSection id="market-clock" title="Market clock">
          <Definitions
            items={[
              {
                name: 'Trading hours',
                meaning:
                  '09:15 to 15:30 for NSE and BSE, and 09:30 to 16:00 for NYSE and Nasdaq. Auctions, special sessions and trading before the open or after the close are left out.',
              },
              {
                name: 'Holidays and early closes',
                meaning:
                  'From lists that are part of Tickwise. A year that the exchange hasn’t published yet has no holidays in it, and a closing on short notice is missing until we add it.',
              },
              {
                name: 'Your time',
                meaning:
                  'Taken from the clock and time zone of your device. If the clocks change within two weeks, it says when the hours move.',
              },
            ]}
          />
        </ClosedInfoSection>
        <ClosedInfoSection id="company-ratios" title="Company ratios">
          <p>
            Ratios use the latest full financial year, not the last four quarters. Those with a
            price in them follow the live price.
          </p>
          <Definitions
            items={[
              {
                name: 'P/E ratio',
                meaning: 'Price ÷ earnings per share. Left out when the company made a loss.',
              },
              { name: 'Market cap', meaning: 'Price × number of shares.' },
              { name: 'ROE', meaning: "Net profit ÷ shareholders' equity at the end of the year." },
              {
                name: 'Debt / Equity',
                meaning:
                  "Total debt ÷ shareholders' equity. Left out for financial companies, which borrow as part of their business.",
              },
              {
                name: 'EPS growth',
                meaning:
                  'Average yearly growth over the last three years. Left out if either end was a loss.',
              },
              { name: 'Dividend yield', meaning: "The year's dividend per share ÷ price." },
              {
                name: 'Dividend history',
                meaning:
                  'All dividends for a financial year added up, per share. In India the last one for a year is usually paid after it ends, and still counts for it. The percentage is the dividend ÷ earnings per share. The latest payments include those for the year in progress.',
              },
              {
                name: '5-year average',
                meaning:
                  "The average of the last five financial years. For P/E, it uses each year's closing price. Within 3% of it counts as near.",
              },
              {
                name: 'Sector figure',
                meaning:
                  'The median of the companies in that sector and market that Tickwise covers, including the company itself. Needs at least three.',
              },
              {
                name: 'Similar companies',
                meaning:
                  'Compares P/E (lower is better), ROE (higher), Debt / Equity (lower) and EPS growth (higher). Differences within 10% count as equal, and so do those within 1 point of ROE or growth or 0.05 of debt. A company is listed if it is better on at least two more ratios than it is worse on, and made a profit. The same sector comes first, then companies in other sectors between half and twice the market cap. Dividend yield is left out, as a high one can come from a falling price.',
              },
              {
                name: 'Price over a year',
                meaning:
                  'The latest price compared with the close a year ago. It has no effect on which companies are listed.',
              },
              {
                name: 'Years profit rose',
                meaning:
                  'How often net profit was higher than the year before, over the last ten years. It has no effect on which companies are listed either.',
              },
              {
                name: 'Place in the sector',
                meaning:
                  'Among the companies in the same sector and market that Tickwise covers, for each of the four ratios. Equal values share a place. Needs at least three companies.',
              },
            ]}
          />
        </ClosedInfoSection>
        <ClosedInfoSection id="what-if-valuation" title="What-if valuation">
          <p>
            This works out what a share would be worth if some assumptions came true. They are yours
            to change, so the result is neither a forecast nor a price target.
          </p>
          <Definitions
            items={[
              {
                name: 'Worth today',
                meaning:
                  'The profit per share of the latest financial year grows by the same rate every year. At the end, a share costs that profit × the P/E at the end. This price and the dividends on the way are each divided by (1 + the return you want) for every year until you get them, and added up.',
              },
              {
                name: 'Growth in the price',
                meaning:
                  'The same calculation backwards, also called a reverse DCF: the growth rate at which the worth equals the live price. The sliders start there, so that the first result is the price itself and not an opinion of ours.',
              },
              {
                name: 'P/E at the end',
                meaning:
                  "Starts at the median of the sector, or the company's own 5-year average if we cover too few companies in the sector. Starting at today's P/E would give nearly every stock the same growth: the return you want, less the dividends.",
              },
              {
                name: 'Return you want',
                meaning:
                  'Starts at 12% a year for India and 10% for the US. These are round numbers to begin with, not a recommendation.',
              },
              {
                name: 'Dividends',
                meaning:
                  'The average part of the profit paid out over the last five years, at most all of it. They are assumed to stay at that part of the profit.',
              },
              {
                name: 'Its own past',
                meaning:
                  'The average yearly growth of the profit per share over ten years, or fewer if there are no accounts or no profit that far back. Within one point counts as about as fast.',
              },
              {
                name: 'Other stocks',
                meaning:
                  'How many others of the same market that we cover grew at least that fast. This is over three years, as growth over ten years is only loaded for one stock at a time.',
              },
              {
                name: 'After a loss',
                meaning:
                  'A loss has no growth rate. Instead it shows the profit per share that the price needs at the end: price × (1 + the return you want) for each year ÷ the P/E at the end, without dividends.',
              },
              {
                name: 'Banks and other financial companies',
                meaning:
                  'The same calculation, as it only counts what shareholders get. It adds the growth that the kept profit can pay for: the 5-year average ROE × the part of the profit that is not paid out.',
              },
            ]}
          />
          <p>
            Most DCF calculators use a company&apos;s free cash flow, the cash left after costs and
            investments. Our data doesn&apos;t have it, so we use profits and don&apos;t guess the
            rest. The result is too high for a company that turns little of its profit into cash,
            and it leaves out taxes, new shares, share buybacks and spare cash. The first year of
            growth counts from today, although the latest accounts are already some months old.
          </p>
        </ClosedInfoSection>
        <ClosedInfoSection id="news" title="News">
          <Definitions
            items={[
              {
                name: 'When a story came out',
                meaning:
                  "Compared with the market's own trading hours on that day, including holidays and early closes.",
              },
              {
                name: 'Price since',
                meaning:
                  'The latest price compared with the last close before the story came out. For a story during trading, that is the close of the day before, so the move includes what happened earlier that day. Dividends are left out. On the page of an index, an ETF or a trust, it is the move of that one.',
              },
              {
                name: 'Stories about an index or an ETF',
                meaning:
                  'An index has stories about itself and its five largest companies that Tickwise covers. An ETF has stories about the fund and about what it follows: an index with those companies, or gold. A REIT or an InvIT has stories about itself only.',
              },
            ]}
          />
        </ClosedInfoSection>
        <ClosedInfoSection id="why-did-it-move" title="Why did it move?">
          <Definitions
            items={[
              {
                name: 'Unusual day',
                meaning:
                  'From twice the usual move, which is the standard deviation of the 60 daily moves before that day. It covers the past 250 trading days, from close to close.',
              },
              {
                name: 'Beside the market',
                meaning:
                  'Compares an unusual day with the main index of the same market. It moved the same way if it went at least half as far in the same direction, and against the stock if it went the other way.',
              },
              {
                name: 'Which day a story belongs to',
                meaning:
                  'The first trading day that could react to it. A story from after the close counts for the next one. For results only the date is known, not the hour.',
              },
              {
                name: 'What is missing',
                meaning:
                  'Tickwise has the last five stories of a company, its yearly results and its dividends. For older days it says that there may have been news. Something that came out before a move isn’t shown as its reason.',
              },
            ]}
          />
        </ClosedInfoSection>
        <ClosedInfoSection id="comparing" title="Comparing stocks, ETFs or trusts">
          <Definitions
            items={[
              {
                name: 'Performance',
                meaning:
                  "The latest price compared with the last close on or before the first day of the range. YTD starts from the last close of the previous year. All stocks start on the same day: if one has a shorter history, all start later. On days when a stock didn't trade, it keeps its last close.",
              },
              {
                name: 'Include dividends',
                meaning:
                  'Each dividend buys more of the same stock at the close of its ex-dividend date, or at the next close if it did not trade then. The small figure is the difference to the change in price alone. The worst fall then includes dividends too. Taxes and fees are left out. Real prices tend to drop on the ex-dividend date, but the simulated ones do not.',
              },
              {
                name: 'One market and one type',
                meaning:
                  'Only stocks of the same market are compared, as currencies and usual ratios differ between countries. The same goes for ETFs, and for REITs and InvITs. The three never mix, as a fund has no profit or sales of its own, for example. REITs and InvITs can be compared with each other, and it always says which is which.',
              },
              {
                name: 'Worst fall',
                meaning:
                  'The deepest fall from the highest close before it, within the range. It uses closing prices, so falls within a day are left out.',
              },
              {
                name: 'Strongest figure',
                meaning:
                  'Follows the same four ratios and the same limits for a small difference as similar companies. All that are too close to the best to call are marked, and none if that is every company.',
              },
              {
                name: 'Battle',
                meaning:
                  'Six rounds for two stocks. P/E, ROE, Debt / Equity and EPS growth follow the rules above. The other two are the share of years when profit rose, where the better one has to lead by more than 0.15, and the price over a year, where it has to lead by more than 5 points. Those two also need a lead of more than 10% of the better figure. A round without a figure for both is not counted, such as debt for a bank.',
              },
              {
                name: 'Factor radar',
                meaning:
                  'For each factor, the share of the other stocks in the same market on Tickwise that a stock beats, with half for equal ones. It is a rank, so two close figures can be apart on the radar. A factor that one of the two lacks is left out.',
              },
              {
                name: 'Price against the sector',
                meaning: 'P/E ÷ the sector figure. Differences within 3% count as about the same.',
              },
              {
                name: 'Returns and costs of ETFs',
                meaning:
                  'The yearly fee is already taken off the price, so it is part of the change. What a fund pays out is not included. The costs in money are worked out as on the page of an ETF, with a growth of 8% a year before the fee as an example.',
              },
              {
                name: 'Returns of REITs and InvITs',
                meaning:
                  'Payouts are included unless you turn that off, and work like dividends: each one buys more of the same trust at the close of its ex-date. Your own money coming back counts too, as you did receive it. The small figure is the change in price alone. If a trust began to pay after the start of the range, only its price counts before that, and the page says so.',
              },
              {
                name: 'Payouts side by side',
                meaning:
                  'Worked out as on the page of a REIT or an InvIT, and in the Screener. There is no yield with less than a full year of payouts. What they are made of is taken from the last payouts of a usual year, or from all of them for a newer trust. If the trust has not said it for those, the latest year for which it has is used, which is usual for US REITs. Without any, it says “Not known”.',
              },
              {
                name: 'Overlap of two ETFs',
                meaning:
                  'For each company in both funds, the smaller of its two weights, added up. That counts the companies that Tickwise covers, so it is the least that the funds share. The most is that figure plus the smaller of the two parts that aren’t covered. Two funds that follow the same index, or both hold gold, count as practically the same.',
              },
            ]}
          />
        </ClosedInfoSection>
        <ClosedInfoSection id="screener" title="Screener">
          <Definitions
            items={[
              {
                name: 'Company figures',
                meaning:
                  'The same ratios as on the stock pages, from the latest full financial year. Market cap, P/E and dividend yield follow the live price.',
              },
              {
                name: 'Figures of an ETF',
                meaning:
                  'The yearly fee is the real one, as on the page of the ETF. The number of companies and the part of the largest one are those of what it holds, at the previous close. A fund with several sectors counts as “Many sectors”, however large one of them is.',
              },
              {
                name: 'Figures of a REIT or an InvIT',
                meaning:
                  'Worked out as on its page. The payout yield is what it paid in the last twelve months ÷ the live price. It is left out with less than a full year of payouts, as it would look too low. The part of own money is that of the last twelve months, or of the latest year for which the trust has said it. For US REITs, that is usually the year before. The yield without own money leaves that part out. What it owns is what most of it is. Stocks, ETFs and trusts are never in the same list.',
              },
              {
                name: 'P/E against its sector',
                meaning:
                  'P/E ÷ the middle P/E of its sector in the same market − 1. Needs at least three companies with a P/E.',
              },
              {
                name: 'Price figures',
                meaning:
                  'From about a year of closing prices, with the live price as the latest one. A month is 30 days and a year 365. The 50- and 200-day averages are simple ones, and RSI and MACD use the settings below.',
              },
              {
                name: '52-week high and low',
                meaning:
                  'How far the price is below the highest, or above the lowest, price of the past 365 days, today included.',
              },
              {
                name: 'Passing a filter',
                meaning:
                  'Figures are compared as they are shown, so an ROE of 14.96% passes “at least 15%”. The limits themselves pass. Without the figure, nothing passes.',
              },
              {
                name: 'What holds back the most',
                meaning:
                  'The filter without which the most would match, while all others stay as they are.',
              },
              {
                name: 'Just missed',
                meaning:
                  'Fails a single filter, by at most 15% of the distance between the two quarter marks of the market. Half of all stocks, ETFs or trusts lie between these marks. Only shown with two filters or more.',
              },
              {
                name: 'Ideas to start from',
                meaning:
                  'Their limits are common rules of thumb. They were not tested on past prices, so they say nothing about future returns.',
              },
            ]}
          />
        </ClosedInfoSection>
        <ClosedInfoSection id="watchlist" title="Watchlist">
          <Definitions
            items={[
              {
                name: 'Since added',
                meaning:
                  'The latest price compared with the price when you pressed the star. If that price is missing, the close of that day is used. Dividends are not included.',
              },
              {
                name: 'Since you last looked',
                meaning:
                  'Measured from your last visit, which ends after four hours away. A move is unusual from twice the standard deviation of the 60 daily moves before that visit, times the square root of the trading days since. New 52-week highs and lows and reaching the buy zone for Month are mentioned too. At most four of each type are named: stocks, ETFs, REITs and InvITs, and indices, the most unusual ones first. An index has no buy zone.',
              },
              {
                name: 'How varied are these stocks?',
                meaning:
                  'Counts stocks only. Warns when at least half of the stocks are in one sector. "The same way" is the share of days in the last year on which two stocks both rose or both fell. 75% matches a correlation of about 0.7. Needs three stocks, and 100 days in common.',
              },
            ]}
          />
        </ClosedInfoSection>
        <ClosedInfoSection id="time-machine" title="Time Machine">
          <Definitions
            items={[
              {
                name: 'The draw',
                meaning:
                  'Every stock of the market is equally likely, and so is every day with at least 500 trading days before it and a known outcome. A mystery stock is shown as if it cost 100 on the day of the call.',
              },
              {
                name: 'Outcome',
                meaning:
                  'From the close on the day of the call to the close 5, 21 or 250 trading days later. An unchanged price counts as lower. Dividends and costs are left out. The lowest and highest on the way include prices during the day.',
              },
              {
                name: 'Clues',
                meaning:
                  'Use only prices up to that day. "How often it rose before" covers all earlier periods of the same length since 2016. They overlap, so for a year there are only a few separate ones.',
              },
              {
                name: 'Indicators',
                meaning:
                  'Worked out from daily candles up to the last day that is shown, so they never hint at the hidden days. For a mystery stock, they use the same scale as its price.',
              },
              {
                name: 'Points',
                meaning:
                  '100 − 400 × (the chance you gave to what did not happen)². At 60%, that is +36 or −44, at 75% +75 or −125, and at 90% +96 or −224.',
              },
              {
                name: 'Sure, or too sure?',
                meaning:
                  'Compares how many calls came true with how many should have, from 20 calls that are not pure guesses. It gives a verdict only outside the 95% range of luck, and treats calls as independent.',
              },
            ]}
          />
        </ClosedInfoSection>
        <ClosedInfoSection id="thesis-tracker" title="Thesis Tracker">
          <Definitions
            items={[
              {
                name: 'Price conditions',
                meaning:
                  'Checked at the close of every trading day since you added the condition, and not during the day. The 200-day average is the simple one. A fall counts from the highest close since you wrote the thesis.',
              },
              {
                name: 'Company conditions',
                meaning:
                  'For stocks only, as a fund has no such accounts and the profit of a REIT or an InvIT says little about what it can pay. Checked with the yearly accounts on the day they came out. Growth in sales and a dividend cut compare a year with the one before. Growth in profit per share is the average over 3 years.',
              },
              {
                name: 'Payout condition',
                meaning:
                  'For REITs and InvITs. At every ex-date, the payouts of the last twelve months are compared with those of the twelve before, in the same number. Any smaller total counts as a cut, from 0.1%. A payout that is 35 days late counts as missed. It needs two years of payouts, and includes your own money coming back.',
              },
              {
                name: 'P/E condition',
                meaning: 'The close ÷ the yearly profit per share that was known on that day.',
              },
              {
                name: 'No longer holds',
                meaning:
                  'A condition that was true at some check since you added it, and isn’t at the latest one. A ratio that is missing because of a loss, or because the company owes more than it owns, counts as not true.',
              },
              {
                name: 'Close to your limit',
                meaning:
                  'Within 1 percentage point, or within 3% of the limit for prices, P/E and debt.',
              },
              {
                name: 'Held before',
                meaning:
                  'The last 250 closes, 10 yearly results or 20 payouts for which the condition can be checked.',
              },
              {
                name: 'Limits filled in',
                meaning:
                  'Set from the figure now: 15% away for a price, 25% higher for P/E and debt, half for growth, and a fifth lower for ROE and margin, then rounded. A fall starts at 20%.',
              },
            ]}
          />
        </ClosedInfoSection>
        <ClosedInfoSection id="alerts" title="Alerts">
          <Definitions
            items={[
              {
                name: 'A price or a level',
                meaning:
                  'Reached when the price is at your level or past it. If the price jumps over the level, you see the first price after the jump.',
              },
              {
                name: 'A move in a day',
                meaning:
                  'Counts up and down from the previous close. If it has already moved that far today, the alert starts with the next trading day.',
              },
              {
                name: 'While Tickwise was closed',
                meaning:
                  'It goes through the 5-minute candles since you set the alert, or hourly ones after about 60 trading days, so the time shown is the start of that candle. If you close Tickwise right after setting an alert, up to the first 5 minutes can be missed, or the first hour with hourly candles.',
              },
              {
                name: 'How far away a level is',
                meaning:
                  'The distance ÷ its usual daily move. It says how big the distance is, not how likely or how soon the price gets there.',
              },
              {
                name: 'How long it waits',
                meaning: 'Each alert tells you once and ends after 365 days.',
              },
            ]}
          />
        </ClosedInfoSection>
        <ClosedInfoSection id="horizon-lens" title="Horizon Lens">
          <p>
            Each horizon starts with a chart that is common for that way of trading. It doesn&apos;t
            change how anything is calculated, and you can change every setting.
          </p>
          <Definitions
            items={[
              { name: 'Day', meaning: '5-minute candles with EMA 20, VWAP and RSI.' },
              { name: 'Month', meaning: 'Daily candles with EMA 20, EMA 50 and RSI.' },
              { name: 'Year', meaning: 'Weekly candles with EMA 50, SMA 200 and RSI.' },
            ]}
          />
        </ClosedInfoSection>
        <ClosedInfoSection id="chart-indicators" title="Chart indicators">
          <p>
            The settings are fixed for now. Indicators use the real candles, also when the chart
            shows Heikin-Ashi.
          </p>
          <Definitions
            items={[
              {
                name: 'EMA 20 and 50',
                meaning: 'Exponential averages of the closing price over 20 and 50 candles.',
              },
              { name: 'SMA 200', meaning: 'Simple average of the closing price over 200 candles.' },
              {
                name: 'Bollinger Bands',
                meaning:
                  '20-candle simple average, with lines 2 standard deviations above and below.',
              },
              {
                name: 'VWAP',
                meaning:
                  'Average of high, low and close, weighted by volume. Starts again each trading day, and is only available up to 1H.',
              },
              { name: 'Supertrend', meaning: '10-candle ATR with a multiplier of 3.' },
              { name: 'RSI', meaning: "14 candles, with Wilder's smoothing." },
              {
                name: 'MACD',
                meaning: '12 and 26-candle exponential averages, with a 9-candle signal line.',
              },
              { name: 'ATR', meaning: "14 candles, with Wilder's smoothing." },
            ]}
          />
        </ClosedInfoSection>
        <ClosedInfoSection id="in-plain-words" title="In plain words">
          <p>
            The readings use the candles on your chart, including the one still forming, so they can
            change until it is finished. We count which way they point but give no verdict.
          </p>
          <Definitions
            items={[
              {
                name: 'Averages and VWAP',
                meaning:
                  'Up if the price is above the line, down if below. No direction within a quarter of an ATR of it.',
              },
              { name: 'Supertrend', meaning: 'The way of its current trend.' },
              { name: 'RSI', meaning: 'Up above 55, down below 45, no direction in between.' },
              {
                name: 'MACD',
                meaning:
                  'Up if its line is above both zero and the signal line, down if below both.',
              },
              {
                name: 'Bollinger Bands and ATR',
                meaning:
                  'Never have a direction. Smaller or bigger than usual means over 25% away from the median of the last 100 candles.',
              },
            ]}
          />
        </ClosedInfoSection>
        <ClosedInfoSection id="buy-zones" title="Buy zones">
          <p>
            All horizons use the same idea: a small dip while the price is rising. The zone runs
            from an average down to half an ATR below it. The settings are the same for every stock
            and only finished candles count, so a zone can&apos;t change until the next candle is
            finished. The timeframe of your chart makes no difference.
          </p>
          <Definitions
            items={[
              {
                name: 'Day',
                meaning:
                  '5-minute candles. Needs a close above VWAP, where the zone starts. Stop-loss 2 ATR below VWAP, target 4 ATR above it. Sells at the close of the day. No buying in the first 15 or last 30 minutes.',
              },
              {
                name: 'Month',
                meaning:
                  'Daily candles. Needs a close above EMA 20, where the zone starts, and EMA 20 above EMA 50. Stop-loss 2 ATR below EMA 20, target 4 ATR above it. Sells after 15 trading days at the latest.',
              },
              {
                name: 'Year',
                meaning:
                  'Weekly candles. Needs a close above EMA 50, where the zone starts, and EMA 50 above SMA 200. Stop-loss 3 ATR below EMA 50, target 6 ATR above it. Sells after 52 weeks at the latest.',
              },
            ]}
          />
        </ClosedInfoSection>
        <ClosedInfoSection id="signal-receipts" title="Signal receipts">
          <p>
            A receipt tests the buy zones above on past prices: about three months for Day, and
            everything there is since 2016 for Month and Year. When in doubt, it assumes the worse
            outcome.
          </p>
          <Definitions
            items={[
              {
                name: 'Buying',
                meaning:
                  'At the top of the zone, or at the open if that is already inside it, in the candle after the zone was known. One trade at a time.',
              },
              {
                name: 'Selling',
                meaning:
                  'At the stop-loss, the target or the end of the longest hold. If a candle reached both levels, the stop-loss counts. If the price jumped past the stop-loss, the worse price counts.',
              },
              {
                name: 'Costs',
                meaning:
                  'Taken off every trade, for buying and selling together. India: 0.3%, or 0.15% within a day. US: 0.2%, or 0.1% within a day. These are estimates.',
              },
              {
                name: 'Win rate',
                meaning:
                  'Trades with a gain after costs. Shown from 30 trades, with its 95% range (Wilson).',
              },
              {
                name: 'Any time',
                meaning:
                  'Buying at the open of every candle where the rule allows buying, with the same stop-loss and target distances, longest hold and costs.',
              },
              {
                name: 'Verdict',
                meaning:
                  "Better or worse if the average result is further from buying at any time than its 95% margin. This treats a stock's trades as independent.",
              },
              {
                name: 'All stocks',
                meaning:
                  'Every trade in the market counts once. Buying at any time is weighted so that each stock counts as much as it does in the trades. There is no verdict, as stocks move together.',
              },
            ]}
          />
          <p>
            The prices are simulated and move at random, so expect no real advantage from any setup.
            A few stocks will look better or worse by luck. See also the{' '}
            <Link to="/disclaimer">disclaimer</Link>.
          </p>
        </ClosedInfoSection>
        <ClosedInfoSection id="risk-and-fomo-checks" title="Risk reality check and FOMO check">
          <Definitions
            items={[
              {
                name: 'Past falls',
                meaning:
                  'Buys at the open of every past candle and takes the lowest price within the holding time: the same day for Day, 15 trading days for Month (both from about four years of daily candles), and 52 weeks for Year (weekly candles since 2016). Costs are not included.',
              },
              {
                name: '1 time in 20',
                meaning:
                  'Only 5% of those falls were bigger. The periods overlap, so one crash counts in many of them.',
              },
              {
                name: 'Amount that fits',
                meaning:
                  'Your limit ÷ the 1 in 20 fall, rounded down to two digits. It assumes you hold on without a stop-loss.',
              },
              {
                name: 'Jump or drop',
                meaning:
                  "A rise among the biggest 10% of this stock's moves, or a fall among the lowest 10%, over an hour of trading (Day), 5 trading days (Month) or 13 weeks (Year), in up to 1,000 candles.",
              },
              {
                name: 'What came after',
                meaning:
                  'Whether the close was higher an hour of trading, 15 trading days or 52 weeks later. Jumps closer together than that count once. Below 10 cases, no share is shown.',
              },
            ]}
          />
        </ClosedInfoSection>
      </ClosedInfoSections>
    </InfoPage>
  )
}
