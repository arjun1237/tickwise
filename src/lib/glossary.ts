export const termGroups = [
  'market',
  'fund',
  'company',
  'chart',
  'indicator',
  'signal',
  'screener',
  'thesis',
  'practice',
] as const

/** Places on the Learn page that can be linked to. */
export type LessonAnchor =
  | 'basics'
  | 'share'
  | 'company-size'
  | 'indices'
  | 'candles'
  | 'candle-parts'
  | 'candle-shapes'
  | 'chart-types'
  | 'timeframes'
  | 'volume'
  | 'trends'
  | 'direction'
  | 'support'
  | 'indicators'
  | 'moving-averages'
  | 'bollinger'
  | 'supertrend'
  | 'vwap'
  | 'rsi'
  | 'macd'
  | 'atr'
  | 'company'
  | 'profit'
  | 'ratios'
  | 'pe'
  | 'price-counts-on'
  | 'debt'
  | 'dividends'
  | 'dividend-yield'
  | 'ways'
  | 'etfs'
  | 'fund-fees'
  | 'overlap'
  | 'gold'
  | 'trusts'
  | 'payout-parts'
  | 'signals'
  | 'buy-zone'
  | 'stop-and-target'
  | 'receipt'
  | 'risk'
  | 'losses'
  | 'bad-stretch'
  | 'fomo'
  | 'spreading'
  | 'past-results'
  | 'questions'

export interface Term {
  /** Also the anchor on the glossary page */
  id: string
  name: string
  /** What an abbreviation stands for */
  full?: string
  group: (typeof termGroups)[number]
  meaning: string
  /** Where the Learn page explains it with drawings */
  lesson?: LessonAnchor
}

/** Every explained term. The glossary page and the "?" buttons both read from here. */
const definitions = {
  share: {
    name: 'Share',
    group: 'market',
    lesson: 'share',
    meaning:
      'A small part of a company. Whoever owns it owns that part of the business. Also called a stock.',
  },
  index: {
    name: 'Index',
    group: 'market',
    lesson: 'indices',
    meaning:
      'A figure that follows a group of stocks together. It shows how a market is doing without looking at each stock.',
  },
  nifty: {
    name: 'NIFTY 50',
    group: 'market',
    lesson: 'indices',
    meaning: 'An index of 50 of the largest companies on the National Stock Exchange of India.',
  },
  sensex: {
    name: 'SENSEX',
    full: 'Sensitive index',
    group: 'market',
    lesson: 'indices',
    meaning: 'An index of 30 large companies on the Bombay Stock Exchange.',
  },
  bankNifty: {
    name: 'NIFTY Bank',
    group: 'market',
    lesson: 'indices',
    meaning: 'An index of the largest banks on the National Stock Exchange of India.',
  },
  sp500: {
    name: 'S&P 500',
    full: 'Standard & Poor’s 500',
    group: 'market',
    lesson: 'indices',
    meaning: 'An index of about 500 of the largest US companies. Bigger companies count for more.',
  },
  nasdaqComposite: {
    name: 'Nasdaq Composite',
    group: 'market',
    lesson: 'indices',
    meaning:
      'An index of nearly all stocks on the Nasdaq exchange, many of them technology companies.',
  },
  dowJones: {
    name: 'Dow Jones',
    group: 'market',
    lesson: 'indices',
    meaning:
      'An index of 30 large US companies. Stocks with a higher price count for more, whatever the size of the company.',
  },
  indexWeight: {
    name: 'Weight in an index',
    group: 'market',
    lesson: 'indices',
    meaning:
      'How much of an index one company makes up. At a weight of 10%, a rise of 1% in the share lifts the index by 0.1%. In most indices the value of the company decides the weight. In the Dow Jones it is the price of one share.',
  },
  indexPoints: {
    name: 'Index points',
    group: 'market',
    lesson: 'indices',
    meaning:
      'The unit an index is counted in, as it has no price in money. A big company with a small move can shift the index by more points than a small company with a big move.',
  },
  etf: {
    name: 'ETF',
    full: 'Exchange-traded fund',
    group: 'fund',
    lesson: 'etfs',
    meaning:
      'A fund that you buy and sell like a share. Most follow an index: one unit gives you a small part of every company in it. Some hold gold instead. It can fall as far as what it holds.',
  },
  fundUnit: {
    name: 'Unit',
    group: 'fund',
    lesson: 'etfs',
    meaning:
      'One part of a fund or a trust, as a share is one part of a company. In India, you can only buy whole ones. In the US, they are called shares too, and some brokers also sell a fraction of one.',
  },
  followingIndex: {
    name: 'Following an index',
    full: 'Also called tracking',
    group: 'fund',
    lesson: 'etfs',
    meaning:
      'The fund buys the companies of an index in about the same weights, so that it rises and falls with it. Nobody picks the companies that look best. It ends up slightly behind the index, mostly because of its fee.',
  },
  goldEtf: {
    name: 'Gold ETF',
    group: 'fund',
    lesson: 'gold',
    meaning:
      'A fund that keeps gold bars in a vault. One unit stands for a small amount of gold, so its price follows that of gold, minus the fee. Gold earns nothing by itself, so you only gain if its price rises.',
  },
  fundHouse: {
    name: 'Fund house',
    group: 'fund',
    lesson: 'fund-fees',
    meaning:
      'The company that runs a fund and takes its fee. What the fund holds is kept apart from the money of the fund house. Its website has the current fee and the full list of what is inside.',
  },
  fundFee: {
    name: 'Expense ratio',
    group: 'fund',
    lesson: 'fund-fees',
    meaning:
      'What a fund takes for its work each year, as a part of your money in it. You never get a bill: the fund takes a little every day, so its price grows more slowly than what it follows.',
  },
  growthBeforeFee: {
    name: 'Growth before the fee',
    group: 'fund',
    lesson: 'fund-fees',
    meaning:
      'How much your money would grow in a year if the fund took no fee. It is your own assumption, not a forecast. Nobody knows it, and in some years it is negative.',
  },
  fundContents: {
    name: 'Fund contents',
    group: 'fund',
    lesson: 'etfs',
    meaning:
      'What a fund has bought with the money of its investors. An index fund holds the companies of its index, each with about the same weight. A gold fund holds gold bars in a vault.',
  },
  fundOverlap: {
    name: 'Overlap of two funds',
    group: 'fund',
    lesson: 'overlap',
    meaning:
      'How much of the money in two funds is in the same companies. If a company is 10% of one fund and 6% of the other, 6% is shared. With a high overlap, both rise and fall together, so owning both spreads your money less than it seems.',
  },
  reit: {
    name: 'REIT',
    full: 'Real estate investment trust',
    group: 'fund',
    lesson: 'trusts',
    meaning:
      'Owns buildings, such as offices, malls or warehouses, and collects the rent. You buy and sell a part of it like a share. It has to pay out most of what it earns: at least 90%, by rules that differ a little between India and the US.',
  },
  invit: {
    name: 'InvIT',
    full: 'Infrastructure investment trust',
    group: 'fund',
    lesson: 'trusts',
    meaning:
      'The Indian kind of trust for infrastructure, such as power lines or toll roads. It has to pay out at least 90% of the cash it can hand out. Some of its rights, such as to collect a toll, end after a fixed number of years.',
  },
  trustPayout: {
    name: 'Payout of a trust',
    full: 'Distribution',
    group: 'fund',
    lesson: 'trusts',
    meaning:
      'Cash that a REIT or an InvIT pays for every unit you own, usually every quarter. It can be made of several parts, such as dividends, interest and your own money coming back. It isn’t fixed and can fall.',
  },
  ownMoneyBack: {
    name: 'Your own money coming back',
    full: 'Return of capital',
    group: 'fund',
    lesson: 'payout-parts',
    meaning:
      'The part of a payout that doesn’t count as earned. In India, it is mostly a loan that the trust gave to its own companies and gets repaid. In the US, the trust paid out more than its profit for tax. It isn’t a warning by itself, as the cash often comes from rent. But it isn’t a gain either, so a yield with a lot of it looks better than it is.',
  },
  payoutYield: {
    name: 'Payout yield',
    group: 'fund',
    lesson: 'payout-parts',
    meaning:
      'What a trust paid out in a year, compared with its price. It also rises when the price falls. Without the part that is your own money coming back, it shows what you earned.',
  },
  payoutParts: {
    name: 'What a payout is made of',
    group: 'fund',
    lesson: 'payout-parts',
    meaning:
      'Income is mostly rent. Dividends and interest come from the companies that the trust owns, which hold the buildings, power lines or roads. Gains come from selling property for more than it cost. The rest can be your own money coming back. Indian trusts say it with each payout, US ones once a year. Each part can be taxed differently.',
  },
  occupancy: {
    name: 'Occupancy',
    group: 'fund',
    lesson: 'trusts',
    meaning:
      'How much of the space is let. Empty space brings no rent, so a falling figure can mean smaller payouts later.',
  },
  sector: {
    name: 'Sector',
    group: 'market',
    lesson: 'indices',
    meaning:
      'Companies in the same line of business, such as Technology or Energy. Compare a company with its own sector first.',
  },
  marketHours: {
    name: 'Trading hours',
    group: 'market',
    meaning:
      'When an exchange is open, so that prices can change. It is 09:15 to 15:30 in India and 09:30 to 16:00 in New York, from Monday to Friday except on holidays. Outside these hours you see the last price. Tickwise leaves out the auctions and special sessions around them, such as Muhurat trading on Diwali and trading before the open or after the close in the US.',
  },
  earlyClose: {
    name: 'Early close',
    group: 'market',
    meaning:
      'A trading day that ends sooner than usual. US exchanges close at 13:00 on a few days beside a holiday, such as the day after Thanksgiving. Fewer people tend to trade on such days.',
  },
  previousClose: {
    name: 'Previous close',
    group: 'market',
    meaning: "The last price of the trading day before. Today's change is measured from it.",
  },
  dayRange: {
    name: 'Day range',
    group: 'market',
    meaning:
      'The lowest and highest price of the trading day so far. The mark shows where the price is now, and the percentage how far it has moved since the market opened. The change beside the price also counts the jump from the previous close.',
  },
  yearRange: {
    name: '52-week range',
    group: 'market',
    meaning:
      'The lowest and highest price of the last year, and how much the price changed in that year. A price near the top has had a strong year, but that says nothing about the next one.',
  },
  unusualMove: {
    name: 'Unusual move',
    group: 'market',
    meaning:
      'A move at least twice as far as this stock usually moves in a day. 3% is a lot for a calm stock and nothing special for a jumpy one, so each is measured against itself. It says that something is different today, not whether the price goes on or turns back.',
  },
  sectorPeriods: {
    name: 'How sectors have done',
    group: 'market',
    meaning:
      "How far the prices in each sector moved over a day, a week, a month and a year. Compare a sector with the row for all stocks: +2% is weak when everything else rose 5%. These are price changes. They don't show how much money went in or out, or which sector does well next.",
  },
  nearEdge: {
    name: 'Near a 52-week high or low',
    group: 'market',
    meaning:
      'Within 2% of the highest or lowest price of the last year. A stock near its high is not too expensive for that reason alone, and one near its low is not a bargain. Look at why it got there.',
  },
  mood: {
    name: 'Market mood',
    group: 'market',
    meaning:
      "Tickwise's own score from 0 to 100. It combines how many stocks are up, how far they moved, and how close they are to their high of the day. It describes today and doesn't predict tomorrow.",
  },
  dayStory: {
    name: 'Day Story',
    group: 'market',
    meaning:
      'The trading day played back in under half a minute. Tickwise finds the moments when the market turned and names the companies that moved it most in between. It shows who moved the market, not why: the reason can be news, or nothing in particular.',
  },
  bubbles: {
    name: 'Market bubbles',
    group: 'market',
    meaning:
      'A picture of the market with a bubble for every stock. Bubbles further right have risen more today, and those further left have fallen more. Bigger bubbles are more valuable companies. The height has no meaning: bubbles only move up or down to make room.',
  },
  heatmap: {
    name: 'Heatmap',
    group: 'market',
    meaning:
      'A map with a box for every stock. Bigger boxes are more valuable companies, and the colour and percentage show how far the price moved.',
  },
  bull: {
    name: 'Bull and bear market',
    group: 'market',
    meaning:
      'A bull market is a long period of rising prices, and a bear market one of falling prices.',
  },
  sinceSameDay: {
    name: 'Change since the same day',
    group: 'market',
    meaning:
      'Every line starts at 0% on the same day, so a ₹300 stock and a ₹3,000 stock can be compared. A line at +20% means the price is 20% higher than on that day. Dividends and payouts only count if they are included.',
  },
  withDividends: {
    name: 'With dividends',
    full: 'Total return',
    group: 'market',
    lesson: 'dividends',
    meaning:
      'The change in price plus the dividends paid on the way, each used to buy more of the same stock. Without them, a company that pays out much of its profit looks worse than it was for its owners. Taxes and fees are left out.',
  },
  withPayouts: {
    name: 'With payouts',
    full: 'Total return',
    group: 'fund',
    lesson: 'trusts',
    meaning:
      'The change in price plus what a REIT or an InvIT paid out on the way, each payout used to buy more of the same trust. As trusts pay out most of what they earn, the price alone shows only a part of the result. Your own money coming back counts too, as you did receive it. Taxes and fees are left out.',
  },
  worstFall: {
    name: 'Worst fall',
    group: 'market',
    lesson: 'losses',
    meaning:
      'The deepest fall from an earlier high in the time shown, measured at closing prices. It shows what an owner had to sit through on the way, which the change at the end hides. Often called the maximum drawdown.',
  },

  sampleStory: {
    name: 'Sample story',
    group: 'market',
    meaning:
      "Shows how the news works until Tickwise can display real headlines. It isn't real news and doesn't say that anything happened. It opens a lesson.",
  },
  sinceStory: {
    name: 'Price since a story',
    group: 'market',
    meaning:
      'How far the price moved from the last close before a story came out until now. It shows what happened after the story, not because of it. News is often in the price within minutes, so a move you read about has usually happened already. On the page of an index, an ETF or a trust, it is the move of that one, even if the story is about one of its companies.',
  },
  sinceAdded: {
    name: 'Since you added it',
    group: 'market',
    meaning:
      "How far the price moved since you put it on your watchlist. It shows how your idea is doing over time, which one day can't. Dividends are left out.",
  },
  sinceLastLook: {
    name: 'Since you last looked',
    group: 'market',
    meaning:
      'What changed since your last visit to the watchlist. A move is mentioned if it is at least twice what is usual for it in that time, so a calm day stays quiet. New 52-week highs and lows and buy zones that were reached are mentioned too.',
  },
  sameWay: {
    name: 'Moving the same way',
    group: 'market',
    lesson: 'spreading',
    meaning:
      'On how many days of the last year two stocks both rose or both fell. Unrelated stocks do so on about half of all days. From 75%, they behave almost like one stock, so owning both spreads your risk less than it seems.',
  },

  valuation: {
    name: 'Price against the sector',
    group: 'company',
    lesson: 'pe',
    meaning:
      "How a company's P/E compares with the middle one of its own sector and market. Costing less isn't always a bargain: investors may expect problems. Costing more can be fair for a company that earns more on its money.",
  },
  marketCap: {
    name: 'Market cap',
    full: 'Market capitalisation',
    group: 'company',
    lesson: 'company-size',
    meaning:
      "What all of a company's shares are worth together: the price times the number of shares. It shows a company's size, which the price of one share doesn't.",
  },
  similarCompany: {
    name: 'Similar companies',
    group: 'company',
    lesson: 'ratios',
    meaning:
      'Companies in the same market that are in the same sector, or at most twice as big or half as big. One is listed as stronger if it is better on at least two more of four ratios than it is worse on: P/E, ROE, debt and profit growth. The price over a year and the years when profit rose are there to put that in context. If the price fell, a company can cost less for its profit partly because of that, so find out why first.',
  },
  battle: {
    name: 'Battle',
    group: 'company',
    lesson: 'ratios',
    meaning:
      'Two stocks of one market compared in six rounds: value (P/E), quality (ROE), low debt, growth, steadiness of profit and the price over a year. A round goes to the better figure, or to nobody if the two are close. The score counts every round the same, which may not suit you.',
  },
  factorRadar: {
    name: 'Factor radar',
    group: 'company',
    meaning:
      'A shape that shows where a stock is strong and weak. Each corner is one factor, and the further out the line reaches, the more of the other stocks in its market it beats. A lopsided shape means strong on some things and weak on others.',
  },
  revenue: {
    name: 'Revenue',
    group: 'company',
    lesson: 'profit',
    meaning: 'Everything a company earned from its sales in a year, before any costs.',
  },
  netProfit: {
    name: 'Net profit',
    group: 'company',
    lesson: 'profit',
    meaning: 'What is left of the revenue after all costs, interest and tax.',
  },
  yearsProfitRose: {
    name: 'Years profit rose',
    group: 'company',
    lesson: 'profit',
    meaning:
      'In how many of the last 10 years the net profit was higher than in the year before. It shows how steady the growth was, but not how big.',
  },
  netMargin: {
    name: 'Net margin',
    group: 'company',
    lesson: 'profit',
    meaning:
      'The share of its sales that a company keeps as profit. At 10%, it keeps 10 of every 100 it sells for.',
  },
  equity: {
    name: 'Equity',
    group: 'company',
    lesson: 'profit',
    meaning: "The shareholders' money in a company: what it owns minus what it owes.",
  },
  eps: {
    name: 'EPS',
    full: 'Earnings per share',
    group: 'company',
    lesson: 'ratios',
    meaning: "The company's yearly profit divided by its number of shares.",
  },
  epsGrowth: {
    name: 'EPS growth',
    full: 'Growth of earnings per share',
    group: 'company',
    meaning:
      'How fast the profit per share grew. "3-yr" is the average growth per year over the last three years.',
  },
  pe: {
    name: 'P/E ratio',
    full: 'Price-to-earnings ratio',
    group: 'company',
    lesson: 'pe',
    meaning:
      'The price divided by the earnings per share. At a P/E of 20, you pay 20 for every 1 of yearly profit. A high P/E often means investors expect growth, and a low one that they expect problems. After a loss there is none, as there is no profit to compare the price with.',
  },
  growthInPrice: {
    name: 'Growth in the price',
    full: 'Reverse DCF',
    group: 'company',
    lesson: 'price-counts-on',
    meaning:
      "How fast the profit has to grow for today's price to give you the return you want. It turns the usual question around: not what a share is worth, but what has to come true. Compare it with what the company has managed before.",
  },
  dcf: {
    name: 'DCF',
    full: 'Discounted cash flow',
    group: 'company',
    lesson: 'price-counts-on',
    meaning:
      'A way to work out what a share is worth: add up the money you expect from it, and count later money for less. Tickwise uses the dividends and the price of the share at the end. Small changes in the assumptions change the result a lot.',
  },
  wantedReturn: {
    name: 'Wanted return',
    full: 'Also called the discount rate',
    group: 'company',
    lesson: 'price-counts-on',
    meaning:
      'What you want to earn a year for taking the risk of owning a share. It should be more than a savings account or a government bond pays. The more you want, the less a share is worth to you today.',
  },
  endPe: {
    name: 'P/E at the end',
    group: 'company',
    lesson: 'price-counts-on',
    meaning:
      "What people will pay for each 1 of the company's profit at the end of the years you chose. Nobody knows it. A high P/E tends to come down once a company grows more slowly, so today's may not last.",
  },
  freeCashFlow: {
    name: 'Free cash flow',
    group: 'company',
    meaning:
      "The cash that is left after a company has paid its costs and investments. It can be well below the profit, for example when customers pay late or new factories are needed. Tickwise's data doesn't have it.",
  },
  selfFundedGrowth: {
    name: 'Growth it can fund itself',
    full: 'Also called sustainable growth',
    group: 'company',
    meaning:
      "How fast a company can grow on the profit it keeps: its ROE times the part of the profit that it doesn't pay out. A bank has to hold its own money against what it lends, so to grow faster than this for long, it usually has to sell new shares or earn more.",
  },
  roe: {
    name: 'ROE',
    full: 'Return on equity',
    group: 'company',
    lesson: 'ratios',
    meaning:
      "Yearly profit as a share of the shareholders' money in the company. A lot of debt can push it up.",
  },
  debtToEquity: {
    name: 'Debt / Equity',
    full: 'Debt-to-equity ratio',
    group: 'company',
    lesson: 'debt',
    meaning:
      "What the company has borrowed compared with the shareholders' money in it. Below 1, it has borrowed less than that. Normal levels differ a lot between sectors. It says little about banks and other lenders, as borrowing is their business.",
  },
  dividend: {
    name: 'Dividend',
    group: 'company',
    lesson: 'dividends',
    meaning:
      'A part of the profit that a company pays to its shareholders in cash, for every share they own. No company has to pay one, and it can be cut at any time.',
  },
  exDate: {
    name: 'Ex-date',
    full: 'Ex-dividend date',
    group: 'company',
    lesson: 'dividends',
    meaning:
      'The first day on which a share is sold without its next dividend. To get it, you have to own the share before that day. The price often falls by about the dividend then, so buying just before it gains nothing.',
  },
  payout: {
    name: 'Payout ratio',
    group: 'company',
    lesson: 'dividends',
    meaning:
      "The part of the yearly profit that is paid out as dividends. Above 100%, a company pays more than it earns, which it can't do for long.",
  },
  dividendYield: {
    name: 'Dividend yield',
    group: 'company',
    lesson: 'dividend-yield',
    meaning:
      'Cash paid to shareholders in a year, as a share of the price. It also rises when the price falls, so a high yield can be a warning.',
  },
  median: {
    name: 'Median',
    group: 'company',
    meaning:
      "The middle value of a group. One extreme company can't distort it, unlike an average.",
  },
  financialYear: {
    name: 'FY',
    full: 'Financial year',
    group: 'company',
    meaning:
      'The 12 months a company reports on. FY26 is the one that ends in 2026. In India it usually ends in March.',
  },
  promoters: {
    name: 'Promoters',
    group: 'company',
    meaning: 'In India, the founders or the group that controls a company.',
  },
  institutions: {
    name: 'Institutions',
    group: 'company',
    meaning:
      'Professional investors such as mutual funds, pension funds and insurers. In India, foreign and domestic ones are listed separately.',
  },
  insiders: {
    name: 'Insiders',
    group: 'company',
    meaning: "In the US, a company's directors and top managers.",
  },
  publicHolders: {
    name: 'Public',
    group: 'company',
    meaning: 'Everyone who is not in one of the other groups, such as private investors.',
  },
  filing: {
    name: 'Filing',
    group: 'company',
    meaning:
      'An official document that a listed company has to publish, such as its results or important news. In the US it goes to the SEC, the market regulator, and in India to the stock exchanges, such as NSE. It is the original source, so use it to check a headline.',
  },
  crore: {
    name: 'Crore and lakh',
    group: 'company',
    meaning:
      'Indian units, shortened to Cr and L. A lakh is 100,000 and a crore is 10 million, or 100 lakh.',
  },

  horizon: {
    name: 'Horizon',
    group: 'chart',
    lesson: 'timeframes',
    meaning:
      'How long you plan to keep a stock. Day is for intraday trades, bought and sold on the same day. Month is for swing trades, which last days to weeks. Year is for investing over a year or more.',
  },
  timeframe: {
    name: 'Timeframe',
    group: 'chart',
    lesson: 'timeframes',
    meaning:
      'How long each candle covers: 1m, 5m and 15m are minutes, 1H is an hour, 1D a day, 1W a week and 1M a month. Mind the capital: 1m is a minute, 1M a month.',
  },
  candle: {
    name: 'Candles',
    group: 'chart',
    lesson: 'candle-parts',
    meaning:
      'Each candle shows the price over one period. The thick part runs from the first to the last price, and the thin lines, called wicks, reach the highest and lowest. Green closed higher than it opened, red lower.',
  },
  line: {
    name: 'Line',
    group: 'chart',
    lesson: 'chart-types',
    meaning:
      'Joins the last price of each period. Easy to read, but it hides how far the price moved in between.',
  },
  heikinAshi: {
    name: 'Heikin-Ashi',
    full: 'Japanese for "average bar"',
    group: 'chart',
    lesson: 'chart-types',
    meaning:
      'Candles that are averaged with the one before, which makes trends easier to see. Their prices were never traded.',
  },
  ohlc: {
    name: 'Open, high, low, close',
    group: 'chart',
    lesson: 'candle-parts',
    meaning: 'The first, highest, lowest and last price of a period. Often shortened to OHLC.',
  },
  volume: {
    name: 'Volume',
    group: 'chart',
    lesson: 'volume',
    meaning:
      'How many shares were traded in a period. A price move with high volume had many people behind it. The bars have the colour of their candle.',
  },
  eventMarks: {
    name: 'Events on the chart',
    group: 'chart',
    meaning:
      'An arrow marks a day when the price moved unusually far for this stock. Letters mark what came out: N for a story in the news, R for the results of a year, and D for the first day without the next dividend. They show what happened around the same time, not why the price moved. Select a candle to read about that day. They are there from 1D up.',
  },
  ownMove: {
    name: 'Usual move',
    group: 'chart',
    meaning:
      'How far the price of this stock typically moves in a day, up or down, over the 60 trading days before. On about two days out of three it stays within that. A move twice as big counts as unusual.',
  },
  trend: {
    name: 'Trend',
    group: 'chart',
    lesson: 'direction',
    meaning: 'The general direction of the price, up or down, behind the small moves.',
  },
  support: {
    name: 'Support and resistance',
    group: 'chart',
    lesson: 'support',
    meaning:
      'Price levels where a fall (support) or a rise (resistance) stopped several times before. They can break at any time.',
  },
  momentum: {
    name: 'Momentum',
    group: 'chart',
    meaning: 'How fast the price is moving in one direction.',
  },
  volatility: {
    name: 'Volatility',
    group: 'chart',
    meaning: 'How much a price swings, up and down. More volatility means more risk.',
  },

  indicator: {
    name: 'Indicators',
    group: 'indicator',
    lesson: 'indicators',
    meaning:
      'Lines and figures worked out from past prices and volume. They can make a chart easier to read, but they often give false signals. They all come from the same past prices, so several that agree are not separate proof.',
  },
  sma: {
    name: 'SMA',
    full: 'Simple moving average',
    group: 'indicator',
    lesson: 'moving-averages',
    meaning:
      'The average closing price of the last candles, drawn as a line. SMA 200 covers 200 candles. Every candle counts equally.',
  },
  ema: {
    name: 'EMA',
    full: 'Exponential moving average',
    group: 'indicator',
    lesson: 'moving-averages',
    meaning:
      'A moving average in which recent candles count for more, so it reacts faster than a simple one. The number, as in EMA 20, is how many candles it covers.',
  },
  bollinger: {
    name: 'Bollinger Bands',
    group: 'indicator',
    lesson: 'bollinger',
    meaning:
      'Lines above and below a moving average. They move apart when the price swings more and closer together when it is calm.',
  },
  vwap: {
    name: 'VWAP',
    full: 'Volume-weighted average price',
    group: 'indicator',
    lesson: 'vwap',
    meaning:
      "The average price of the day's trades so far, in which bigger trades count for more. Starts again every trading day.",
  },
  supertrend: {
    name: 'Supertrend',
    group: 'indicator',
    lesson: 'supertrend',
    meaning:
      'A line that stays below the price in an uptrend and above it in a downtrend. It changes sides when a candle closes beyond it.',
  },
  rsi: {
    name: 'RSI',
    full: 'Relative strength index',
    group: 'indicator',
    lesson: 'rsi',
    meaning:
      'From 0 to 100. Above 70 the price has risen fast, often called overbought, and below 30 it has fallen fast, or oversold. It can stay there for a long time in a strong trend.',
  },
  macd: {
    name: 'MACD',
    full: 'Moving average convergence divergence',
    group: 'indicator',
    lesson: 'macd',
    meaning:
      'The gap between a fast and a slow moving average, with an average of that gap (the signal line) beside it. The bars show the distance between the two lines.',
  },
  atr: {
    name: 'ATR',
    full: 'Average true range',
    group: 'indicator',
    lesson: 'atr',
    meaning:
      'How far the price usually moves in one candle, in either direction. It says nothing about which way.',
  },

  buyZone: {
    name: 'Buy zone',
    group: 'signal',
    lesson: 'buy-zone',
    meaning:
      'A narrow range of prices where a fixed rule would buy, instead of one exact price. It only appears while the price is rising, and moves with every finished candle. On the chart, it is the shaded band.',
  },
  pullback: {
    name: 'Pullback',
    group: 'signal',
    lesson: 'buy-zone',
    meaning:
      'A small, short fall while the price is rising. Nobody can tell at the time whether it is a pause or the end of the rise.',
  },
  stopLoss: {
    name: 'Stop-loss',
    group: 'signal',
    lesson: 'stop-and-target',
    meaning:
      'The price at which to sell to keep a loss small. The percentage is measured from the top of the buy zone. If the price jumps past it, for example overnight, the loss is bigger.',
  },
  target: {
    name: 'Target',
    group: 'signal',
    lesson: 'stop-and-target',
    meaning:
      'The price at which to sell with a gain. Here it is always twice as far away as the stop-loss. It is part of the rule, not a prediction.',
  },
  longestHold: {
    name: 'Longest hold',
    group: 'signal',
    lesson: 'stop-and-target',
    meaning:
      'When to sell if the price has reached neither the stop-loss nor the target. Day sells at the close of the same day, Month after 15 trading days and Year after 52 weeks.',
  },
  signalReceipt: {
    name: 'Signal receipt',
    group: 'signal',
    lesson: 'receipt',
    meaning:
      'What would have happened if you had followed the buy zones of a horizon in the past: every trade, the losses included. It describes the past and predicts nothing.',
  },
  winRate: {
    name: 'Win rate',
    group: 'signal',
    lesson: 'receipt',
    meaning:
      'How many of 100 past trades ended with a gain after costs. A high win rate can still lose money if the losses are bigger than the gains.',
  },
  likelyRange: {
    name: 'Likely range',
    group: 'signal',
    lesson: 'receipt',
    meaning:
      'Luck plays a part in every win rate. This range shows which win rates would fit the past trades too. The more trades there are, the narrower it gets. Also called a 95% confidence interval.',
  },
  anyTime: {
    name: 'Buying at any time',
    group: 'signal',
    lesson: 'receipt',
    meaning:
      'The same stock, stop-loss, target, longest hold and costs, but bought at every possible moment instead of waiting for the zone. If a signal does no better than this, waiting for it added nothing.',
  },
  averageResult: {
    name: 'Average result',
    group: 'signal',
    lesson: 'receipt',
    meaning:
      'The gains and losses of all past trades added up and divided by their number. The costs of buying and selling are already taken off.',
  },
  badStretch: {
    name: 'Bad stretch',
    group: 'signal',
    lesson: 'bad-stretch',
    meaning:
      'How far the price fell below the purchase in the worst 1 of 20 past periods. It uses the lowest point on the way, not the end, as that is what an owner has to sit through.',
  },
  fomo: {
    name: 'FOMO',
    full: 'Fear of missing out',
    group: 'signal',
    lesson: 'fomo',
    meaning:
      'The urge to buy quickly because the price is rising and others seem to profit. The check shows whether the latest move is unusual for this stock, and what came after such moves.',
  },
  screener: {
    name: 'Screener',
    group: 'screener',
    meaning:
      'A tool that goes through all stocks, all ETFs, or all REITs and InvITs of a market and keeps those that pass your filters. It gives you a list to look into, not a list to buy.',
  },
  screen: {
    name: 'Screen',
    group: 'screener',
    meaning:
      'A set of filters, such as “ROE at least 15%” and “Debt / Equity at most 1”, “Yearly fee at most 0.1%” for ETFs, or “Payout yield at least 5%” for REITs and InvITs. Only what passes all of them is listed.',
  },
  peAgainstSector: {
    name: 'P/E against its sector',
    group: 'screener',
    lesson: 'pe',
    meaning:
      'How much more or less the profit of a company costs than is usual in its sector. −20% means that its P/E is a fifth lower than the middle one. That can be a bargain, or investors expect worse from it.',
  },
  pastMonth: {
    name: 'Past month',
    group: 'screener',
    meaning: 'How far the price moved in the last 30 days. Dividends and payouts are left out.',
  },
  pastYear: {
    name: 'Past year',
    group: 'screener',
    meaning:
      'How far the price moved in the last 365 days. Dividends and payouts are left out, so an owner got more than this if there were any.',
  },
  justMissed: {
    name: 'Just missed',
    group: 'screener',
    meaning:
      'Stocks, ETFs, REITs or InvITs that fail only one of your filters, and only by a little. A company with an ROE of 14.8% is hardly different from one with 15%, but a limit has to be somewhere.',
  },
  joinedAndLeft: {
    name: 'Joined and left',
    group: 'screener',
    meaning:
      'Which stocks, ETFs, REITs or InvITs started or stopped matching a saved screen since you last marked it as seen. The price or another figure changed. It says nothing about whether to buy or sell.',
  },
  thesis: {
    name: 'Thesis',
    group: 'thesis',
    meaning:
      'Why you own or want a stock, an ETF, a REIT or an InvIT, written down. It helps you later to tell a real reason to think again from a bad day.',
  },
  condition: {
    name: 'Condition',
    group: 'thesis',
    meaning:
      'Something that has to stay true for your reason to make sense, such as a dividend that isn’t cut. Tickwise can check it, because it is about a figure and not a feeling.',
  },
  fallFromHigh: {
    name: 'Fall from its high',
    group: 'thesis',
    lesson: 'losses',
    meaning:
      'How far the price is below its highest close since you wrote the thesis. It moves up with the price, so it also notices when a gain melts away. Older highs don’t count.',
  },
  brokenCondition: {
    name: 'No longer holds',
    group: 'thesis',
    meaning:
      'A condition was true and isn’t any more. Prices count at the close of a day, so a dip in between breaks nothing. It is a fact about your own rule and doesn’t tell you to sell.',
  },
  heldBefore: {
    name: 'Held before',
    group: 'thesis',
    meaning:
      'How often a condition was true in the past, over a year of closes or ten years of results. If it often wasn’t, it will probably break soon without anything being wrong.',
  },
  goalposts: {
    name: 'Moving the goalposts',
    group: 'thesis',
    meaning:
      'Making a condition easier after it broke, so that your reason still seems right. Sometimes that is fair, as things change. Tickwise notes every change, so you can judge it later.',
  },
  alert: {
    name: 'Alert',
    group: 'thesis',
    meaning:
      'Tells you once when a stock, an ETF, a REIT, an InvIT or an index reaches a level you chose, or moves far in one day. It saves you from checking all the time. It is a reminder to look again, not a signal to buy or sell, and Tickwise places no orders.',
  },
  usuallyHigher: {
    name: 'How often it rose before',
    full: 'Also called the base rate',
    group: 'practice',
    meaning:
      'Out of all earlier periods of the same length, how many ended with a higher price. Start from this figure, and move away from it only if you have a good reason.',
  },
  yearPlace: {
    name: 'Place in the past year',
    group: 'practice',
    meaning:
      'Where the price stands between the lowest and highest close of the year before that day: 0% is the lowest and 100% the highest.',
  },
  sureness: {
    name: 'How sure you are',
    group: 'practice',
    meaning:
      'The chance you give yourself of being right. 50% is a coin toss. If you say 75%, about 3 in 4 of those calls should come true.',
  },
  practicePoints: {
    name: 'Practice points',
    full: 'Based on the Brier score',
    group: 'practice',
    meaning:
      'A right call earns points and a wrong one costs points, more of both the surer you were. A pure guess earns nothing. Over many calls you do best by saying how sure you really are.',
  },
  calibration: {
    name: 'Sure or too sure?',
    full: 'Also called calibration',
    group: 'practice',
    meaning:
      'Whether your calls come true as often as you said. Many people are right less often than they feel, and take too much risk because of it.',
  },
} satisfies Record<string, Omit<Term, 'id'>>

export type TermId = keyof typeof definitions

export const allTerms: Term[] = Object.entries(definitions).map(([id, term]) => ({ id, ...term }))

/** The explanations of one or more terms, in the order asked for. */
export const explain = (...ids: TermId[]): Term[] => ids.map((id) => ({ id, ...definitions[id] }))

export interface Abbreviation {
  short: string
  full: string
  note?: string
}

/** Abbreviations in Tickwise that have no entry of their own above. */
const usedInTickwise: Abbreviation[] = [
  { short: '1m, 5m, 15m', full: '1, 5 and 15 minutes', note: 'Length of a candle.' },
  { short: '1H, 1D, 1W, 1M', full: '1 hour, day, week and month', note: 'Length of a candle.' },
  { short: '5-yr avg', full: 'Five-year average' },
  { short: '/yr', full: 'Per year' },
  { short: 'pts', full: 'Percentage points', note: 'From 10% to 12% is up 2 points.' },
  { short: 'Prev. close', full: 'Previous close' },
  { short: 'L', full: 'Lakh', note: '100,000.' },
  { short: 'Cr', full: 'Crore', note: '10 million, or 100 lakh.' },
  { short: 'K', full: 'Thousand' },
  { short: 'M', full: 'Million' },
  { short: 'B', full: 'Billion', note: '1,000 million.' },
  { short: 'T', full: 'Trillion', note: '1,000 billion.' },
  { short: 'NSE', full: 'National Stock Exchange of India', note: "India's largest exchange." },
  { short: 'BSE', full: 'Bombay Stock Exchange', note: "Asia's oldest exchange." },
  { short: 'NYSE', full: 'New York Stock Exchange' },
  {
    short: 'NASDAQ',
    full: 'National Association of Securities Dealers Automated Quotations',
    note: 'A US exchange.',
  },
  { short: 'IST', full: 'India Standard Time' },
  { short: 'ET', full: 'Eastern Time', note: 'The time in New York.' },
  {
    short: 'SEBI',
    full: 'Securities and Exchange Board of India',
    note: "Regulates India's markets.",
  },
  { short: 'SEC', full: 'Securities and Exchange Commission', note: 'Regulates US markets.' },
]

/** Common ones that Tickwise doesn't use, but that people meet elsewhere. */
export const otherAbbreviations: Abbreviation[] = [
  { short: 'ATH', full: 'All-time high', note: 'The highest price ever.' },
  { short: 'CAGR', full: 'Compound annual growth rate', note: 'Average growth per year.' },
  { short: 'CMP', full: 'Current market price' },
  { short: 'DII', full: 'Domestic institutional investor', note: 'An Indian fund or insurer.' },
  { short: 'EBITDA', full: 'Earnings before interest, taxes, depreciation and amortisation' },
  { short: 'F&O', full: 'Futures and options', note: 'Contracts on a later price. High risk.' },
  { short: 'FII, FPI', full: 'Foreign institutional or portfolio investor' },
  {
    short: 'IPO',
    full: 'Initial public offering',
    note: "A company's first sale of shares to the public.",
  },
  { short: 'LTP', full: 'Last traded price' },
  { short: 'NAV', full: 'Net asset value', note: 'The price of one unit of a fund.' },
  { short: 'P/B', full: 'Price-to-book ratio', note: 'Price compared with equity per share.' },
  { short: 'PAT', full: 'Profit after tax', note: 'The same as net profit.' },
  { short: 'QoQ', full: 'Quarter on quarter', note: 'Compared with the quarter before.' },
  { short: 'ROCE', full: 'Return on capital employed', note: 'Like ROE, but counts debt too.' },
  { short: 'SIP', full: 'Systematic investment plan', note: 'Investing a fixed amount regularly.' },
  { short: 'SL', full: 'Stop-loss', note: 'An order to sell if the price falls to a set level.' },
  { short: 'TTM', full: 'Trailing twelve months', note: 'The last four quarters together.' },
  { short: 'YoY', full: 'Year on year', note: 'Compared with a year before.' },
  { short: 'YTD', full: 'Year to date', note: 'Since the start of the year.' },
]

const isShort = (name: string) => /^([A-Z/]{2,}|InvIT)\b/.test(name)

/** Every abbreviation that Tickwise shows, from A to Z. */
export const abbreviations: Abbreviation[] = [
  ...allTerms.flatMap(({ name, full }) => (full && isShort(name) ? [{ short: name, full }] : [])),
  { short: 'OHLC', full: 'Open, high, low, close' },
  ...usedInTickwise,
].sort((a, b) => a.short.localeCompare(b.short, 'en', { numeric: true }))
