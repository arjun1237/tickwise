import { createFileRoute, Link } from '@tanstack/react-router'

import { InfoPage, InfoSection } from '@/ui-lib/common/info-page'
import { pageTitle } from '@/app/page-title'

export const Route = createFileRoute('/how-it-works')({
  head: pageTitle('How it works'),
  component: HowItWorks,
})

function HowItWorks() {
  return (
    <InfoPage
      title="How it works"
      intro="A short tour, from the whole market down to a single stock."
    >
      <InfoSection title="1. Choose a market">
        <p>
          Switch between India and the US at the top of the page. The clock beside the switch shows
          whether that market is open. Select it to see when both markets trade, in their time and
          in yours, and which holiday comes next.
        </p>
      </InfoSection>
      <InfoSection title="2. See how the day is going">
        <p>
          <Link to="/">Markets</Link> is the overview of one market:
        </p>
        <ul>
          <li>
            The latest stories, moving along the top. On the page of a stock, a fund or an index,
            they are about that one. They stop while you point at them, and you can pause them.
          </li>
          <li>
            The main indices and how far they have moved today. Select one to see its chart, which
            companies pushed it up or pulled it down, and how much each of them counts.
          </li>
          <li>Market mood, a score from 0 to 100 for how strong the day is.</li>
          <li>
            The stocks that rose and fell the most, and which of those moves are rare for that
            stock.
          </li>
          <li>
            Ways to invest: a single company, many at once through an ETF, gold, or property through
            a REIT or an InvIT. Each says what you would own, how it can earn you money and what can
            go wrong, and leads to all of them.
          </li>
          <li>How each sector did over a day, a week, a month and a year.</li>
          <li>The stocks close to their highest or lowest price of the year.</li>
          <li>
            A map of every stock by sector. Bigger boxes are bigger companies, and the colour and
            percentage show today&apos;s move.
          </li>
        </ul>
      </InfoSection>
      <InfoSection title="3. Open a stock">
        <p>
          Select a stock anywhere, or search for its name or symbol. Press{' '}
          <kbd className="rounded-sm border bg-inset px-1.5 font-mono text-sm">/</kbd> to jump to
          the search box. It finds the main indices, some ETFs, REITs and InvITs too, and a label
          says which is which. The page of a stock has thirteen parts:
        </p>
        <ul>
          <li>
            <strong>The price</strong>, today&apos;s change, and where the price stands between its
            lowest and highest of the day and of the last 52 weeks.
          </li>
          <li>
            <strong>Horizon Lens</strong>. Choose Day, Month or Year for how long you plan to hold
            the stock, and the page shows what suits it. Day hides the fundamentals and the what-if
            valuation. Each choice remembers the changes you make to its chart.
          </li>
          <li>
            <strong>The chart</strong>, from one minute to one month per candle. Zoom in, draw on it
            or add indicators to it, and save a set you like as a layout to use on any stock.
          </li>
          <li>
            <strong>Why did it move?</strong> Pick a day on the chart to see whether the move was
            unusual for this stock, what the market did, and what came out around then. It never
            claims to know the reason, as many moves have none.
          </li>
          <li>
            <strong>In plain words</strong>: what each indicator on your chart says now, and whether
            they agree.{' '}
          </li>{' '}
          <li>
            {' '}
            <strong>The buy zone</strong>: a range of prices where a fixed rule for your horizon
            would buy, with a stop-loss and a target. If there is none, it says why. It isn&apos;t
            advice.
          </li>
          <li>
            <strong>Similar companies</strong>: up to two in the same sector or of a similar size
            with stronger figures, where they are weaker, and how this stock ranks in its own
            sector. Day leaves this out too.
          </li>
          <li>
            <strong>The fundamentals</strong>: how profitable, indebted and expensive the company
            is, its yearly results and dividends, and who owns it.
          </li>
          <li>
            <strong>What-if valuation</strong>: how much growth today&apos;s price counts on, and
            whether the company has managed that before. Move the sliders for growth, the P/E and
            the return you want to see what a share would be worth if they came true. It isn&apos;t
            a price target.
          </li>
          <li>
            <strong>The signal receipt</strong>: what those buy zones did on past prices, with every
            trade, and whether that was better than buying at any time.
          </li>
          <li>
            <strong>The risk reality check</strong>: enter an amount and what you can accept to
            lose, and see what past falls of this stock would have done to it.{' '}
          </li>{' '}
          <li>
            {' '}
            <strong>The FOMO check</strong>: whether the price has just jumped or dropped unusually
            fast, and what came after such moves before.{' '}
          </li>{' '}
          <li>
            <strong>Stock news</strong>: stories about the company, when each came out, and what the
            price did since. Links lead to real news and official filings.
          </li>
        </ul>
        <p>
          The page of an ETF looks much the same. Instead of the fundamentals, it shows what is
          inside the fund, and what its fee costs you in money over the years. The page of an index
          shows what moved it, the ETFs that follow it and its main companies. Both end with news,
          about the fund or index and about what it holds. Links to official filings are on the
          pages of stocks and US REITs only.
        </p>
        <p>
          REITs own buildings, and InvITs own things like power lines and toll roads. Their page is
          like that of an ETF. Below the chart, it shows what they pay you, how much of that is only
          your own money coming back, and what they own.
        </p>
      </InfoSection>
      <InfoSection title="4. Find stocks, ETFs and REITs that fit">
        <p>
          The <Link to="/screener">Screener</Link> goes through all stocks of one market and keeps
          those that pass your filters, such as “ROE at least 15%”. Switch at the top to filter ETFs
          instead, by their fee and what they hold, or REITs and InvITs, by what they pay and own.
          The three never share a list:
        </p>
        <ul>
          <li>
            Start from an idea, such as “Steady earners”, which also says what it can miss. Or add
            your own filters for the company, the fund or the payouts, and for the price.
          </li>
          <li>
            For REITs and InvITs, the part of the payouts that is only your own money coming back is
            always beside the yield. A high yield with a lot of it looks better than it is.
          </li>
          <li>
            The marks below a filter show where all of them stand in the market. Tall marks pass, so
            you can see whether a limit is strict or easy.
          </li>
          <li>
            If few are left, it says which filter holds back the most and who just missed. Those
            without a figure are named, not silently dropped.
          </li>
          <li>
            Save your filters under a name to see later which ones joined or left. The address of
            the page holds them too, so you can share them.
          </li>
          <li>The bell in a row sets an alert, without leaving your results.</li>
        </ul>
        <p>A match says that the figures fit your filters. It isn&apos;t a tip to buy.</p>
      </InfoSection>
      <InfoSection title="5. Keep the ones you follow">
        <p>
          Use the star to add a stock, an ETF, a REIT, an InvIT or an index to your{' '}
          <Link to="/watchlist">Watchlist</Link>. It remembers the price then and your reason, and
          tells you what changed since your last visit. It is saved in this browser only, so you
          won&apos;t see it on another device.
        </p>
        <p>
          Each type has a table of its own, as an index moves less than most stocks. The bell in a
          row sets an alert, and the notebook starts a thesis. Both open over the list. They look
          different once there is an alert or a thesis.
        </p>
      </InfoSection>
      <InfoSection title="6. Compare before you choose">
        <p>
          <Link to="/compare">Compare</Link> puts up to five stocks of one market side by side, or
          up to five ETFs, or up to five REITs and InvITs. Your first choice decides which of the
          three it is, and the market:
        </p>
        <ul>
          <li>
            <strong>Performance</strong>: how much each rose or fell since the same day, and its
            worst fall on the way. For stocks, you can include dividends. For REITs and InvITs,
            payouts are included from the start, with the change in price alone beside them.
          </li>
          <li>
            <strong>Battle</strong>, for stocks: two of them in six rounds, such as value, growth
            and low debt, with a radar that shows where each one is strong.
          </li>
          <li>
            <strong>Side by side</strong>, for stocks: size, ratios and profit growth, with the
            strongest figure marked.
          </li>
          <li>
            <strong>Price against the sector</strong>, for stocks: whether each costs more or less
            than is usual in its own sector and market.
          </li>
          <li>
            <strong>Costs and contents</strong>, for ETFs: the yearly fee, what it takes from your
            own amount over the years, and how many companies are inside.
          </li>
          <li>
            <strong>Overlap</strong>, for ETFs: how much of two funds is in the same companies. Two
            funds with a high overlap spread your money less than it seems.
          </li>
          <li>
            <strong>Payouts</strong>, for REITs and InvITs: what each pays in a year for its price,
            with and without your own money coming back, and what the payouts are made of.
          </li>
        </ul>
        <p>The address of the page holds your choice, so you can share it with Copy link.</p>
      </InfoSection>
      <InfoSection title="7. Practise without money">
        <p>
          <Link to="/time-machine">Time Machine</Link> shows the chart of a mystery stock up to a
          day in the past. Say whether the price was higher or lower a week, a month or a year
          later, and how sure you are. Then watch what happened.
        </p>
        <p>
          Show the prices as candles or a line, add indicators, and draw on the chart: straight
          lines or a scribble, also into the hidden part. When it plays out, you see how close you
          were. Drawings don&apos;t count for the score and go away with the next chart.
        </p>
        <p>
          You earn the most points by being honest about how sure you are. After 20 calls that
          aren&apos;t pure guesses, it tells you whether you are too sure of yourself. You can also
          choose a stock and a date, without a score.
        </p>
      </InfoSection>
      <InfoSection title="8. Remember why you bought">
        <p>
          In the <Link to="/theses">Thesis Tracker</Link> you write down why you own or want a
          stock, an ETF, a REIT or an InvIT, and what has to stay true for that. Select “Start a
          thesis” on its page, the notebook in your Watchlist, or search for it there. The form
          opens over the page, and asks before it closes if you have written something.
        </p>
        <ul>
          <li>
            Start from a common reason, such as “Pays dividends”, and Tickwise adds conditions that
            fit. Change the limits to what would make you think again.
          </li>
          <li>
            Each condition says whether it is true now and how often it was before, so you notice a
            limit that is too strict.
          </li>
          <li>
            When one no longer holds, you see it on every page, with the day it broke. That is a
            fact about your own condition, not a signal to sell.
          </li>
          <li>
            For an ETF, the conditions are about its price, as a fund has no sales or profit of its
            own. For a REIT or an InvIT, they are also about whether it cuts its payouts. An index
            has no thesis, because nobody can buy it directly.
          </li>
          <li>If you change a condition or your reason later, the thesis keeps a note of it.</li>
        </ul>
        <p>
          Tickwise only checks while it is open. When you come back, it looks at every day you
          missed. There are no emails or messages.
        </p>
      </InfoSection>
      <InfoSection title="9. Let it tell you">
        <p>
          Select “Set alert” on the page of a stock, an ETF, a REIT, an InvIT or an index, or the
          bell in your Watchlist or the Screener, to hear when it reaches a level or moves far in
          one day. <Link to="/alerts">Alerts</Link> lists all of them:
        </p>
        <ul>
          <li>
            While you choose, you see how far away the level is, compared with a usual day, and when
            the price was last there.
          </li>
          <li>Add a note to remember what you wanted to do or check then.</li>
          <li>
            Use the pencil to edit an alert. With a new price or move, it starts waiting again from
            that moment. A new note alone changes nothing else. An alert that was reached can also
            wait for the same thing again.
          </li>
          <li>
            A reached alert shows on every page. If you like, your computer can also notify you
            while you are in another tab.
          </li>
        </ul>
        <p>
          Nothing is checked while Tickwise is closed. When you come back, it goes through what you
          missed. An alert is a reminder to look again, not a signal to buy or sell.
        </p>
      </InfoSection>
      <InfoSection title="Beginner or Pro">
        <p>
          Beginner explains the chart and the figures as you go. Pro replaces the explanations with
          a few more figures and fits more on the screen. Both use the same calculations.
        </p>
      </InfoSection>
      <InfoSection title="Go further">
        <p>
          Select a question mark to see what the term beside it means.{' '}
          <Link to="/learn">Learn the basics</Link> explains stocks, funds and charts with drawings,
          the <Link to="/glossary">glossary</Link> lists all terms and abbreviations, and{' '}
          <Link to="/data-and-methods">data and methods</Link> shows how each figure is worked out.
        </p>
      </InfoSection>
    </InfoPage>
  )
}
