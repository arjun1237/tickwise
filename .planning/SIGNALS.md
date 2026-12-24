# Tickwise: Signals (Phase 3)

**Status: decided on 2026-12-25.** The user left the details to Claude and asked for more than a copy of what others do: each feature should be user friendly and the best in the market. Step 1 (engine) is built in `src/lib/signals`.

Market practice is the starting point. There is no standard buy signal, but finished candles only, costs, one set of settings and gaps through the stop are standard in testing. The dip to EMA 20 and VWAP are common. EMA 50 for Year, 30 trades and the comparison with any time are our choices.

## What makes it better than other sites
- **How sure is it?** A win rate comes with its likely range, such as "47 of 100 won, so probably between 37 and 57".
- **A plain verdict:** better, similar or worse than buying at any time. It says so when our own signal adds nothing.
- **No signal is an answer too.** The page says why there is no zone, instead of always showing something to buy.
- **Every past trade can be seen,** the losses included.
- **Words before numbers.** Beginner explains each part in a sentence, with "?" beside every term.

## The setup
One idea for all three horizons: **a pullback in an uptrend**. The price is above its average, and the buy zone is a narrow band just below that average.

| | Day | Month | Year |
|---|---|---|---|
| Candles | 5m | 1D | 1W |
| Average the zone hangs from | VWAP | EMA 20 | EMA 50 |
| Uptrend means | Close above VWAP | Close above EMA 20, EMA 20 above EMA 50 | Close above EMA 50, EMA 50 above SMA 200 |
| Zone | Average down to 0.5 ATR below it | Same | Same |
| Stop-loss below the average | 2 ATR | 2 ATR | 3 ATR |
| Target above the average (twice the stop) | 4 ATR | 4 ATR | 6 ATR |
| Longest hold | The session's close | 15 trading days | 52 weeks |
| Extra rule | No buying in the first 15 or last 30 minutes | | |

If the conditions aren't met, there is no zone, and the page says so.

## Rules for testing it
- The zone comes from finished candles only. A trade can start on the next candle at the earliest.
- Buy at the top of the zone, or at the open if that is already inside it. No trade if the price opens below the zone.
- If a candle reaches both stop and target, count the stop. If it opens beyond the stop, sell at that worse price.
- On the candle of the purchase, count the stop but not the target, as the order of prices inside it is unknown.
- One trade at a time per stock. A trade that is still open doesn't count.
- Costs per trade, buying and selling together, with taxes and slippage: India 0.3% (0.15% within a day), US 0.2% (0.1% within a day). India's are based on Zerodha's published charges plus slippage. **The US ones are rough: check them before using real data.**
- The same settings for every stock. Never tune them per stock, as that makes past results look better than they are.

## What the receipt shows
- Number of trades and the period, win rate, average result after costs, worst loss, and all past trades.
- **The comparison with buying at any time** under the same stop, target and longest hold. A win rate alone can flatter a setup that adds nothing.
- Below 30 trades: no win rate for the stock, only its trades and the result for all stocks of that market, labelled as such.

## Trial of the finished engine on the 60 simulated stocks (2026-12-25)
| | Day | Month | Year |
|---|---|---|---|
| History | About 3 months (5,000 candles) | 11 years | 11 years |
| Trades per stock (median) | 119 | 80 | 4 |
| Stocks with under 30 trades | 0 | 0 | 60 |
| Win rate | 31.4% | 45.6% | 55.0% |
| Average result after costs | -0.15% | +0.13% | +5.30% |
| Buying at any time: win rate | 35.4% | 46.9% | 56.1% |
| Buying at any time: average | -0.11% | +0.24% | +6.10% |
| Verdict (stocks) | 53 similar, 7 worse | 57 similar, 2 worse, 1 better | All too few trades |
| Stocks with a zone at that moment | 32 | 28 | 37 |
| Calculation per stock | 9 ms | 0.8 ms | 0.6 ms |

- The setup did no better than buying at any time. That is expected: the simulated prices are random, so no setup can have a real edge. The numbers test the engine and the screens, not the setup.
- Win rates of single stocks in Month ran from 30% to 61%, and one stock was even rated "better". With 60 stocks, a few such results come from chance alone. The receipt has to say how uncertain a result is.

## Changes to the plan
- **No Web Worker or Comlink for now.** The calculation takes about 9 ms at most. Look again when the screener tests many stocks at once.
- **Year uses price only.** The mockup's "P/E below its 5-year average" needs the dates on which results were published, which the contract doesn't have.
- **"Done when" for the phase:** every stock shows a zone or says there is none, with a receipt or the reason why there are too few trades.

## Steps
1. Engine and rules in `src/lib/signals`, with tests, including one that no rule looks ahead. ✅
2. Buy zone panel, chart bands, stop-loss and target. ✅
3. Signal receipt and the list of past trades. ✅
4. Plain-language indicators, risk reality check and FOMO check. ✅

Each is its own branch and PR. Glossary, Learn, and Data and methods are updated with each.
