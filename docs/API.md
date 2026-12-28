# Tickwise API

What the frontend expects from the backend: 12 addresses, one live stream and the data formats. The backend is a FastAPI app in its own repo.

Until it exists, a simulator in the browser answers the same requests. The examples below come from it: **the company names are real, the numbers are simulated**. They show Wednesday 23 December 2026, 12:06 in India.

The source of truth in the frontend repo is `src/lib/schemas`. The frontend checks every answer against it, and a section shows an error if anything doesn't fit.

## Rules for every answer

| Rule               | Detail                                                                                                                                 |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| Names              | JSON uses `camelCase`.                                                                                                                 |
| Numbers            | Always JSON numbers, never text. **Pydantic turns `Decimal` into text, so use `float` in the answers.** No `NaN` or infinity.          |
| Missing values     | Send `null`, don't leave the field out. Don't use `response_model_exclude_none`. Only the fields marked `\| None` below can be `null`. |
| Times              | Whole milliseconds since 1970, in UTC: `1797997500000`                                                                                 |
| Dates              | `YYYY-MM-DD`, in the market's own time zone: Asia/Kolkata or America/New_York                                                          |
| Money              | In the currency of the market, in full units: rupees and not crores, dollars and not millions                                          |
| Shares and changes | As a ratio, not a percentage: 2% is `0.02`                                                                                             |
| Order              | Anything over time is oldest first. Only news is newest first.                                                                         |
| Extra fields       | Ignored, so adding one is safe.                                                                                                        |

**Symbols** look like `NSE:RELIANCE`: a prefix, a colon and a ticker in capitals. The prefixes are `NSE`, `BSE`, `NYSE`, `NASDAQ`, and `SP` and `DJ` for US indices. The prefix decides the market. A ticker can have `&`, `.` and `-`, and arrives encoded in an address: `symbol=NSE%3AM%26M`.

**Errors:** any status outside 200 to 299. The frontend looks only at the status, so FastAPI's own error format is fine. Use 404 for an unknown symbol, or for one without the data asked for. Use 400 or 422 for a wrong parameter. The frontend tries once more, then shows a "Try again" button in that section.

**No accounts yet:** all requests are `GET` and need no sign-in. Watchlists, alerts, theses, screens and settings stay in the browser. The frontend also works out signals, indicators, backtests and moods by itself.

## Instrument types

Every instrument has one of four types:

| `type`  | What it is                                    | In use                                                               |
| ------- | --------------------------------------------- | -------------------------------------------------------------------- |
| `stock` | A company                                     | Everywhere                                                           |
| `index` | Such as NIFTY 50. Nobody can buy it directly. | Its own page, Markets, search, watchlist, alerts, "Why did it move?" |
| `etf`   | A fund that trades like a stock               | Its own page, search, watchlist, alerts, theses, Screener, Compare   |
| `trust` | A REIT or an InvIT. `kind` says which.        | Its own page, search, watchlist, alerts, theses, Screener, Compare   |

Types never mix in a ranking or comparison. So **`/api/ratios` and `/api/day` hold stocks only**, and so do fundamentals and dividends. `/api/year` holds one type at a time: stocks, or ETFs or trusts if asked for. An ETF also has quotes, candles, `/api/etf` and a place in `/api/etfs`. An index has quotes, candles and `/api/index-companies`. A trust has quotes, candles, `/api/trust` and a place in `/api/trusts`. Alerts need intraday candles of all three: `5m` and `1h`. A thesis on a trust checks its payouts from `/api/trust`, so a payout has to be in there from its ex-date on.

## Addresses

| Address                | Parameters                              | Answer            | Asked again                  |
| ---------------------- | --------------------------------------- | ----------------- | ---------------------------- |
| `/api/instruments`     | `market`, `type` (optional, repeatable) | `Instrument[]`    | Once per visit               |
| `/api/quotes`          | `symbol` (repeatable)                   | `Quote[]`         | On opening a page, then live |
| `/api/candles`         | `symbol`, `timeframe`, `limit`          | `Candle[]`        | 1 min, or 5 min from `1D` up |
| `/api/fundamentals`    | `symbol`                                | `Fundamentals`    | After 1 hour                 |
| `/api/dividends`       | `symbol`                                | `Dividend[]`      | After 1 hour                 |
| `/api/ratios`          | `market`                                | `CompanyRatios[]` | After 5 min                  |
| `/api/news`            | `market` or `symbol`                    | `NewsStory[]`     | 5 min                        |
| `/api/day`             | `market`                                | `MarketDay`       | 1 min                        |
| `/api/year`            | `market`, `type` (optional)             | `MarketYear`      | 5 min                        |
| `/api/index-companies` | `symbol`                                | `IndexCompanies`  | 5 min                        |
| `/api/etf`             | `symbol`                                | `EtfProfile`      | 5 min                        |
| `/api/etfs`            | `market`                                | `EtfFacts[]`      | 5 min                        |
| `/api/trust`           | `symbol`                                | `TrustProfile`    | After 1 hour                 |
| `/api/trusts`          | `market`                                | `TrustFacts[]`    | After 1 hour                 |

`market` is `IN` or `US`. The last column says how often one open browser tab asks, which helps to choose caching times.

### `/api/instruments`

Every instrument of a market. `type` picks what is in the answer:

| Request                                     | Answer                   |
| ------------------------------------------- | ------------------------ |
| `?market=IN`                                | Every type               |
| `?market=IN&type=stock`                     | Only stocks              |
| `?market=IN&type=index&type=etf&type=trust` | Everything except stocks |

- The order of the **indices** counts: the main one first. The first one stands for the whole market, and the first three are on the Markets page.
- The frontend always asks for one type at a time, so the backend can add a new type before the frontend knows it.

```json
[
  { "type": "index", "symbol": "NSE:NIFTY", "name": "NIFTY 50", "market": "IN" },
  {
    "type": "stock",
    "symbol": "NSE:TCS",
    "name": "Tata Consultancy Services",
    "market": "IN",
    "sector": "Technology",
    "sharesOutstanding": 3620000000
  }
]
```

### `/api/quotes`

The latest price of each symbol: `?symbol=NSE:TCS&symbol=NSE:NIFTY`. Different types can be in one request.

- **One quote per symbol, in the order of the request.** The frontend matches them by position.
- If one symbol is unknown, answer 404 for the whole request.
- Before the open and on days without trading, send the last session.
- `time` is the moment the quote stands for. **After the close, it has to be the closing time or later.** The frontend uses it to tell whether the day's candle is finished. With a last trade at 15:29:58, the day would never count as finished.
- `volume` is what the session traded so far, and 0 for an index.

```json
[
  {
    "symbol": "NSE:TCS",
    "price": 3046.75,
    "previousClose": 3093.6,
    "open": 3080.4,
    "high": 3080.4,
    "low": 3038.95,
    "volume": 154107,
    "time": 1798007760000
  }
]
```

### `/api/candles`

The last `limit` candles, 1 to 5000. The last one can still be changing. If there is less history, send what there is.

| `timeframe`          | A candle starts                                                                                                                |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `1m` `5m` `15m` `1h` | Counted from the open: in India `1h` candles start at 09:15, 10:15 and so on. The last one of a day is cut short by the close. |
| `1D`                 | At the open of the session                                                                                                     |
| `1W`                 | At the open of the first session of the week, which starts on Monday                                                           |
| `1M`                 | At the open of the first session of the month                                                                                  |

- Regular trading hours only: 09:15 to 15:30 in India, 09:30 to 16:00 in the US. Leave out auctions and trading before the open or after the close.
- Adjust prices for splits, as dividends are too. Don't adjust them for dividends: the frontend adds those itself.
- The latest candle and the quote have to agree, as the frontend adds live quotes to the candles.
- Largest requests: 5000 candles of `5m`, `1D` or `1W`, for signal records. For a whole market it asks for each stock, three at a time.

```json
[
  {
    "time": 1797997500000,
    "open": 3080.4,
    "high": 3080.4,
    "low": 3038.95,
    "close": 3046.75,
    "volume": 154107
  }
]
```

### `/api/fundamentals`

The yearly accounts of a company, its sector and its shareholders. 404 for anything but a stock.

- `years`: 1 to 11 published years. The page shows ten, and the eleventh gives the first of them a growth rate.
- `debt` is `null` for financial companies, which borrow to lend.
- `sector`: the median of each ratio over the companies of the same sector and market, this one included. `null` with fewer than 3 companies. A single ratio is `null` if fewer than 3 companies have it.
- `shareholding`: the last five quarters. The shares of a quarter add up to 1. India has `promoters`, `foreignInstitutions`, `domesticInstitutions` and `public`. The US has `insiders`, `institutions` and `public`.

One entry of each list:

```json
{
  "symbol": "NSE:TCS",
  "years": [
    {
      "endDate": "2026-03-31",
      "publishedOn": "2026-05-30",
      "revenue": 1835853409867,
      "netProfit": 357619800000,
      "equity": 1021949467608,
      "debt": 250935576538,
      "earningsPerShare": 98.79,
      "dividendPerShare": 18.51,
      "closingPrice": 2657.8
    }
  ],
  "sector": {
    "priceToEarnings": 33.45,
    "returnOnEquity": 0.2396,
    "debtToEquity": 0.22,
    "earningsGrowth": 0.1577,
    "dividendYield": 0.0057
  },
  "shareholding": [
    {
      "endDate": "2026-09-30",
      "holdings": [
        { "holder": "promoters", "share": 0.3923 },
        { "holder": "foreignInstitutions", "share": 0.1942 },
        { "holder": "domesticInstitutions", "share": 0.111 },
        { "holder": "public", "share": 0.3025 }
      ]
    }
  ]
}
```

### `/api/dividends`

Every past payment whose ex-date has come, adjusted for later splits. An empty list if a company never paid. 404 for anything but a stock.

```json
[{ "exDate": "2026-11-12", "amount": 7.04 }]
```

### `/api/ratios`

The key figures of every stock in a market, at the current price.

| Field             | Formula, with the latest published year                     | `null` if                                      |
| ----------------- | ----------------------------------------------------------- | ---------------------------------------------- |
| `priceToEarnings` | price ÷ earnings per share                                  | No profit                                      |
| `returnOnEquity`  | net profit ÷ equity                                         | Equity is zero or negative                     |
| `debtToEquity`    | debt ÷ equity                                               | No debt figure, or equity is zero or negative  |
| `earningsGrowth`  | (earnings per share ÷ the same 3 years earlier) ^ (1/3) − 1 | Fewer than 4 years, or no profit at either end |
| `dividendYield`   | dividend per share ÷ price                                  | The figure isn't known                         |
| `yearChange`      | price ÷ the close 365 days before the last trading day − 1  | Not listed for that long                       |

If there was no trading on that day a year ago, use the last close before it. `profitRises` counts in how many of the last ten years the net profit was higher than the year before.

```json
[
  {
    "symbol": "NSE:TCS",
    "ratios": {
      "priceToEarnings": 30.84,
      "returnOnEquity": 0.3499,
      "debtToEquity": 0.2455,
      "earningsGrowth": 0.129,
      "dividendYield": 0.0061
    },
    "yearChange": 0.042,
    "profitRises": { "risen": 8, "years": 10 }
  }
]
```

### `/api/news`

The latest headlines about a market, or about one company, index, ETF or trust, newest first. The simulator sends five.

- An index has stories about itself and about its largest companies. The simulator mixes three and two.
- An ETF has stories about the fund itself and about what it follows: its index and the largest companies in it, or gold. The simulator sends two about the fund and three about the rest.

- `url` has to start with `http://` or `https://`.
- `symbols` lists what it is about: companies, indices, ETFs or trusts from the list of instruments. It is empty for the whole market, and for something without a symbol, such as gold. The page links to each of them, except to itself.
- `isSample` is `false` for real news. `true` shows a "Sample" label.

```json
[
  {
    "id": "example-1",
    "title": "Dividends and ex-dates, for shareholders of Tata Consultancy Services",
    "source": "Tickwise Learn",
    "url": "https://tickwise-plum.vercel.app/learn#dividends",
    "publishedAt": 1797997500000,
    "symbols": ["NSE:TCS"],
    "isSample": true
  }
]
```

### `/api/day`

How every stock of a market moved through the session in progress, or the last one.

- `times`: the open, then every five minutes, then the latest time or the close.
- `prices`: **as many as `times`**. The first is the opening price. If a stock didn't trade in between, repeat its last price.

```json
{
  "times": [1797997500000, 1797997800000, 1797998100000],
  "stocks": [{ "symbol": "NSE:TCS", "previousClose": 3093.6, "prices": [3080.4, 3076.55, 3076.95] }]
}
```

### `/api/year`

The year before the latest session, for every stock, ETF or trust of a market. It only changes when a new session opens.

| Request                 | Answer                                                  |
| ----------------------- | ------------------------------------------------------- |
| `?market=IN`            | Stocks, as before `type` existed. **Never add others.** |
| `?market=IN&type=stock` | The same                                                |
| `?market=IN&type=etf`   | Only ETFs                                               |
| `?market=IN&type=trust` | Only REITs and InvITs                                   |

- `today`: when the latest session opened. It isn't in the closes.
- `times`: when each earlier session opened. Go back a little over a year: the simulator sends 265 sessions.
- `stocks`: the list has this name for ETFs and trusts too, as renaming it would break the previous frontend.
- `closes`: **as many as `times`**.
- `low` and `high`: the lowest and highest price during trading in the 365 days before `today`, not only at the close.
- Leave out anything that was listed later than the first of `times`. The frontend then skips a stock or an ETF in these lists. It still lists a trust, with its payouts but without most price figures.

```json
{
  "today": 1797997500000,
  "times": [1764128700000, 1764215100000],
  "stocks": [{ "symbol": "NSE:TCS", "closes": [2792.15, 2777.7], "low": 2630, "high": 3323 }]
}
```

### `/api/index-companies`

The companies of an index and how much each counts in it. 404 for anything but an index.

- `companyCount`: **all** companies in the index, also those Tickwise doesn't cover. The page shows it beside the number of covered ones. A rough figure is fine for an index with thousands.
- `companies`: only stocks that `/api/instruments` lists, the largest weight first. The frontend skips any others, as it has no name or price for them.
- `weight`: the part of the **whole** index, so the weights add up to less than 1 if some companies aren't covered. Don't scale them up to 1: the page calls the sum "how much of the index is covered".
- `weightsFrom`: the trading day whose close the weights are from. Best is the last close before the latest session. If the provider publishes weights less often, send the newest ones with their date, which the page shows.
- If a company has several classes of shares in the index, add their weights up under the one that is listed.

The frontend works out what moved the index: a company's weight × its change today × the previous close of the index gives its points. What is left of the index's own change is shown as "companies not covered".

```json
{
  "symbol": "NSE:NIFTY",
  "companyCount": 50,
  "weightsFrom": "2026-12-22",
  "companies": [
    { "symbol": "NSE:HDFCBANK", "weight": 0.112 },
    { "symbol": "NSE:ICICIBANK", "weight": 0.0838 }
  ]
}
```

### `/api/etf`

What an ETF follows, holds and charges. 404 for anything but an ETF.

- `tracks`: `symbol` only if `/api/instruments` lists that index, as the page links to it. Otherwise `null`, with the name alone.
- `yearlyFee`: the total expense ratio, with taxes and levies on the fee.
- `feeFrom`: the day that fee was valid on. The page shows it.
- `companies`: like `/api/index-companies`, but for the fund itself. A fund can hold fewer companies than its index has. `null` if it holds something else.
- **List every company in the fund that `/api/instruments` lists,** however small. Compare works out from this how much two funds overlap, and takes a company that is missing here as one the fund doesn't hold.
- `gold`: `null` unless it holds gold. `gramsPerUnit` is how much gold one unit stands for, in grams in both markets. It shrinks slowly, as the fund sells gold to pay its fee.
- **If both are `null`,** the page says that Tickwise doesn't know what is inside. So a fund with bonds or silver can be added before the frontend knows about it.

```json
{
  "symbol": "NSE:NIFTYBEES",
  "fundHouse": "Nippon India",
  "tracks": { "name": "NIFTY 50", "symbol": "NSE:NIFTY" },
  "yearlyFee": 0.0004,
  "feeFrom": "2026-12-28",
  "companies": {
    "companyCount": 50,
    "weightsFrom": "2026-12-22",
    "companies": [{ "symbol": "NSE:HDFCBANK", "weight": 0.112 }]
  },
  "gold": null
}
```

```json
{
  "symbol": "NSE:GOLDBEES",
  "fundHouse": "Nippon India",
  "tracks": { "name": "Price of gold in India", "symbol": null },
  "yearlyFee": 0.0081,
  "feeFrom": "2026-12-28",
  "companies": null,
  "gold": { "gramsPerUnit": 0.01 }
}
```

### `/api/etfs`

A few figures of every ETF in a market, so the Screener needs one request and not one for each fund. Compare shows its fees and contents, and the page of an index lists the funds whose `tracks.symbol` it is. They have to agree with `/api/etf`.

- `tracks` and `yearlyFee`: the same as in `/api/etf`. Funds that follow the same thing need the same `name`, also without a `symbol`, as that is how Compare recognises them.
- `holds`: `manySectors` or `oneSector` for companies, counting every company in the fund and using the sectors of `Sector`. `gold` for gold. `null` for anything else, such as bonds or silver: the fund is then listed, but in none of these groups. A mix is `null` too.
- `companies`: `null` if it holds something else.
- `companyCount`: the same as in `/api/etf`.
- `largestWeight`: the part of the fund that is in its largest company, **even if Tickwise doesn't cover that company**.
- The frontend skips a fund that isn't in this list or not in `/api/year?type=etf`.

```json
[
  {
    "symbol": "NSE:NIFTYBEES",
    "tracks": { "name": "NIFTY 50", "symbol": "NSE:NIFTY" },
    "yearlyFee": 0.0004,
    "holds": "manySectors",
    "companies": { "companyCount": 50, "largestWeight": 0.112 }
  },
  {
    "symbol": "NSE:GOLDBEES",
    "tracks": { "name": "Price of gold in India", "symbol": null },
    "yearlyFee": 0.0081,
    "holds": "gold",
    "companies": null
  }
]
```

### `/api/trust`

What a REIT or an InvIT owns and has paid out. 404 for anything else.

- `owns`: what most of it is. `null` for anything not in `TrustHolding`, or a mix without a main part.
- `description`: a few words more, without a full stop at the end. The page adds one.
- `occupancy`: how much of its space is let, from 0 to 1, and the day that was valid on. `null` where it says nothing, as for power lines and roads, or if the trust doesn't publish it.
- `payoutsPerYear`: how many payouts a usual year has, such as 4 or 12. The page takes that many as one year.
- `payouts`: every payout whose ex-date has come, **at least the last five years**, oldest first. Per unit, or per share in the US, before tax, and adjusted for later splits like the prices. An empty list for a trust that hasn't paid yet.
- `parts`: what a payout is made of, adding up to `amount`. **`null` as long as the trust hasn't said it.** Indian trusts say it with each payout. US ones say it for the whole year in the January after it, on Form 1099-DIV: then fill in all payouts of that year. A payout has only the kinds that are more than zero.

| `kind`        | India                                                      | US (box of Form 1099-DIV)                          |
| ------------- | ---------------------------------------------------------- | -------------------------------------------------- |
| `income`      | Not used                                                   | Ordinary dividends (1a)                            |
| `dividend`    | Dividends                                                  | Not used                                           |
| `interest`    | Interest                                                   | Not used                                           |
| `capitalGain` | Gains from selling assets                                  | Capital gain distributions (2a)                    |
| `other`       | Treasury and other income                                  | Not used                                           |
| `ownMoney`    | Repayment, amortisation or return of debt or capital (SPV) | Nondividend distributions, "return of capital" (3) |

```json
{
  "symbol": "NSE:PGINVIT",
  "owns": "powerLines",
  "description": "Power lines and substations in several Indian states, built by Power Grid",
  "occupancy": null,
  "payoutsPerYear": 4,
  "payouts": [
    {
      "exDate": "2026-11-17",
      "amount": 3.0,
      "parts": [
        { "kind": "interest", "amount": 1.69 },
        { "kind": "dividend", "amount": 0.62 },
        { "kind": "other", "amount": 0.01 },
        { "kind": "ownMoney", "amount": 0.68 }
      ]
    }
  ]
}
```

### `/api/trusts`

What the Screener filters every REIT and InvIT of a market by, so it needs one request and not one for each trust. Compare shows yields and the split from it, and takes the payouts for returns over up to five years from `/api/trust`. Each item is a part of `/api/trust` and has to agree with it.

- `owns` and `payoutsPerYear`: the same as in `/api/trust`.
- `payouts`: the same payouts, but only **those since 1 January of the year before last**, such as since 2024-01-01 during all of 2026. That is enough for the last twelve months and, in the US, for the latest year whose split is known. More of them do no harm.
- The backend sends no yields. The frontend works them out from these payouts and the live price, with the same code as on the page of a trust, so both always show the same.
- **List every trust, also a new one.** With less than a year of payouts, or an empty list, it is shown without a yield and doesn't pass a filter for it.
- `parts` is `null` as long as the trust hasn't said what a payout was made of, as in `/api/trust`. If that isn't known for any full set of payouts, the trust is shown without the part of own money.
- The Screener and the payouts in Compare skip a trust that isn't in this list.

```json
[
  {
    "symbol": "NYSE:VICI",
    "owns": "leisure",
    "payoutsPerYear": 4,
    "payouts": [
      {
        "exDate": "2025-12-17",
        "amount": 0.45,
        "parts": [
          { "kind": "income", "amount": 0.4383 },
          { "kind": "ownMoney", "amount": 0.0117 }
        ]
      },
      { "exDate": "2026-03-18", "amount": 0.45, "parts": null }
    ]
  }
]
```

## Live prices

A WebSocket at `/api/stream`, with JSON as text. Each browser tab has one connection, open only while something on screen needs live prices.

**The browser sends** which symbols it wants, of any type:

```json
{ "type": "subscribe", "symbols": ["NSE:TCS", "NSE:NIFTY"] }
```

```json
{ "type": "unsubscribe", "symbols": ["NSE:NIFTY"] }
```

**The server sends** the quotes that changed, in the format of `/api/quotes`:

```json
{
  "type": "quotes",
  "quotes": [
    {
      "symbol": "NSE:TCS",
      "price": 3046.75,
      "previousClose": 3093.6,
      "open": 3080.4,
      "high": 3080.4,
      "low": 3038.95,
      "volume": 154107,
      "time": 1798007760000
    }
  ]
}
```

1. After a `subscribe`, send the current quote of each new symbol at once, even while the market is closed.
2. After that, send a quote only when it changed. Always send the whole quote, as the browser replaces the old one.
3. Collect changes for about a second and send them in one message. The simulator updates a symbol every 5 seconds.
4. At the close, send a last quote with the closing time, for the reason given under `/api/quotes`.
5. Ignore unknown symbols.
6. **Send no other kind of message.** The frontend knows only `quotes`. Use the WebSocket protocol's own ping to keep a connection open.
7. Nothing needs to be remembered for a lost connection. The browser waits 1 second, then 2, 4 and so on up to 30, and subscribes to everything again.

## Types for FastAPI

Python models of everything above. They were tested with Pydantic 2.14 and FastAPI 0.169 against the simulator's answers.

```python
from datetime import date
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field
from pydantic.alias_generators import to_camel

Market = Literal["IN", "US"]
InstrumentType = Literal["stock", "index", "etf", "trust"]
Timeframe = Literal["1m", "5m", "15m", "1h", "1D", "1W", "1M"]
Sector = Literal[
    "Communication",
    "Consumer Discretionary",
    "Consumer Staples",
    "Energy",
    "Financials",
    "Health Care",
    "Industrials",
    "Materials",
    "Technology",
    "Utilities",
]
EtfHolding = Literal["manySectors", "oneSector", "gold"]
TrustHolding = Literal[
    "offices", "malls", "shops", "warehouses", "storage", "healthCare", "leisure",
    "dataCentres", "towers", "powerLines", "roads",
]
PayoutKind = Literal["income", "dividend", "interest", "capitalGain", "other", "ownMoney"]
Holder = Literal[
    "promoters",
    "foreignInstitutions",
    "domesticInstitutions",
    "insiders",
    "institutions",
    "public",
]

Symbol = Annotated[str, Field(pattern=r"^(NSE|BSE|NYSE|NASDAQ|SP|DJ):[A-Z0-9&.-]+$")]
Text = Annotated[str, Field(min_length=1)]
Price = Annotated[float, Field(gt=0)]
Millis = int  # Since 1970, in UTC


class ApiModel(BaseModel):
    model_config = ConfigDict(
        alias_generator=to_camel,  # camelCase in JSON
        validate_by_name=True,  # snake_case in Python
        validate_by_alias=True,
        serialize_by_alias=True,
        allow_inf_nan=False,
    )


# Instruments


class Listed(ApiModel):
    symbol: Symbol
    name: Text
    market: Market


class Stock(Listed):
    type: Literal["stock"] = "stock"
    sector: Sector
    shares_outstanding: Annotated[int, Field(gt=0)]


class Index(Listed):
    type: Literal["index"] = "index"


class Etf(Listed):
    type: Literal["etf"] = "etf"


class Trust(Listed):
    type: Literal["trust"] = "trust"
    kind: Literal["reit", "invit"]


Instrument = Annotated[Stock | Index | Etf | Trust, Field(discriminator="type")]


# Prices


class Quote(ApiModel):
    symbol: Symbol
    price: Price
    previous_close: Price
    open: Price
    high: Price
    low: Price
    volume: Annotated[float, Field(ge=0)]
    time: Millis


class Candle(ApiModel):
    time: Millis
    open: float
    high: float
    low: float
    close: float
    volume: float


class StockDay(ApiModel):
    symbol: Symbol
    previous_close: Price
    prices: list[Price]  # One for each of the times


class MarketDay(ApiModel):
    times: Annotated[list[Millis], Field(min_length=1)]
    stocks: list[StockDay]


class StockYear(ApiModel):
    symbol: Symbol
    closes: list[Price]  # One for each of the times
    low: Price
    high: Price


class MarketYear(ApiModel):
    today: Millis
    times: list[Millis]
    stocks: list[StockYear]


class IndexCompany(ApiModel):
    symbol: Symbol
    weight: Annotated[float, Field(ge=0, le=1)]


class Basket(ApiModel):
    company_count: Annotated[int, Field(gt=0)]
    weights_from: date
    companies: list[IndexCompany]


class IndexCompanies(Basket):
    symbol: Symbol


class Tracks(ApiModel):
    name: Text
    symbol: Symbol | None


class Gold(ApiModel):
    grams_per_unit: Annotated[float, Field(gt=0)]


class EtfProfile(ApiModel):
    symbol: Symbol
    fund_house: Text
    tracks: Tracks
    yearly_fee: Annotated[float, Field(ge=0, le=1)]
    fee_from: date
    companies: Basket | None
    gold: Gold | None


class EtfCompanies(ApiModel):
    company_count: Annotated[int, Field(gt=0)]
    largest_weight: Annotated[float, Field(ge=0, le=1)]


class EtfFacts(ApiModel):
    symbol: Symbol
    tracks: Tracks
    yearly_fee: Annotated[float, Field(ge=0, le=1)]
    holds: EtfHolding | None
    companies: EtfCompanies | None


class Occupancy(ApiModel):
    share: Annotated[float, Field(ge=0, le=1)]
    from_: Annotated[date, Field(alias="from")]


class PayoutPart(ApiModel):
    kind: PayoutKind
    amount: Annotated[float, Field(gt=0)]


class TrustPayout(ApiModel):
    ex_date: date
    amount: Annotated[float, Field(gt=0)]
    parts: Annotated[list[PayoutPart], Field(min_length=1)] | None


class TrustProfile(ApiModel):
    symbol: Symbol
    owns: TrustHolding | None
    description: Text
    occupancy: Occupancy | None
    payouts_per_year: Annotated[int, Field(gt=0)]
    payouts: list[TrustPayout]


class TrustFacts(ApiModel):
    symbol: Symbol
    owns: TrustHolding | None
    payouts_per_year: Annotated[int, Field(gt=0)]
    payouts: list[TrustPayout]


# Companies


class FinancialYear(ApiModel):
    end_date: date
    published_on: date
    revenue: Annotated[float, Field(gt=0)]
    net_profit: float
    equity: float
    debt: Annotated[float, Field(ge=0)] | None
    earnings_per_share: float
    dividend_per_share: Annotated[float, Field(ge=0)]
    closing_price: Price


class Dividend(ApiModel):
    ex_date: date
    amount: Annotated[float, Field(gt=0)]


class KeyRatios(ApiModel):
    price_to_earnings: float | None
    return_on_equity: float | None
    debt_to_equity: float | None
    earnings_growth: float | None
    dividend_yield: float | None


class ProfitRises(ApiModel):
    risen: int
    years: int


class CompanyRatios(ApiModel):
    symbol: Symbol
    ratios: KeyRatios
    year_change: float | None
    profit_rises: ProfitRises


class Holding(ApiModel):
    holder: Holder
    share: Annotated[float, Field(ge=0, le=1)]


class Shareholding(ApiModel):
    end_date: date
    holdings: list[Holding]


class Fundamentals(ApiModel):
    symbol: Symbol
    years: Annotated[list[FinancialYear], Field(min_length=1, max_length=11)]
    sector: KeyRatios | None
    shareholding: Annotated[list[Shareholding], Field(min_length=1)]


class NewsStory(ApiModel):
    id: Text
    title: Text
    source: Text
    url: Annotated[str, Field(pattern=r"^https?://")]
    published_at: Millis
    symbols: list[Symbol]
    is_sample: bool


# Live stream


class StreamRequest(ApiModel):
    type: Literal["subscribe", "unsubscribe"]
    symbols: list[Symbol]


class StreamMessage(ApiModel):
    type: Literal["quotes"] = "quotes"
    quotes: list[Quote]
```

The type filter, as an example of a repeatable parameter. `list_instruments` stands for your data source:

```python
from fastapi import FastAPI, Query

app = FastAPI()


@app.get("/api/instruments")
def instruments(
    market: Market,
    type: Annotated[list[InstrumentType] | None, Query()] = None,
) -> list[Instrument]:
    found = list_instruments(market)
    return [item for item in found if not type or item.type in type]
```

## Changing the API later

The two apps don't go live at the same moment, so **every change has to work with the previous frontend**.

| Change                                                                   | Safe?                                                                                |
| ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------ |
| A new address, field or optional parameter                               | Yes                                                                                  |
| A new instrument type                                                    | Yes, as the frontend asks for each type by name                                      |
| A new value in any other list, such as a sector, holder or symbol prefix | Only after the frontend knows it. One unknown sector fails the whole list of stocks. |
| Removing or renaming a field, or sending `null` where it wasn't allowed  | Only after the frontend no longer needs it                                           |

FastAPI describes the API by itself at `/openapi.json`. The frontend repo will check its schemas against that once the backend exists.

Not designed yet: what ETFs pay out. It will be added here with the page that needs it.

## Still open

1. **How the frontend reaches the backend.** It calls `/api/...` and the stream on its own address, but the backend is a separate Vercel project. Either the frontend's `vercel.json` passes `/api` on, or the frontend gets the backend's address as a setting and the backend allows it through CORS. For the stream, the second way may be the only one. That isn't tested.
2. **WebSockets for FastAPI on Vercel.** Vercel closes a connection after some minutes, which the frontend handles. Whether FastAPI's own WebSockets work there hasn't been tried. Try it before building the stream.
3. **The data provider,** and with it how fresh prices are and what may be shown to the public. Keep the data source a replaceable part, and start with simulated data.
