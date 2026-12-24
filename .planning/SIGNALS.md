# Tickwise: Signals proposal (Phase 3)

**Status: proposed on 2026-12-25, not approved.** Don't build it before the user has agreed.

## The setup
One idea for all three horizons: **a pullback in an uptrend**. The price is above its average, and the buy zone is a narrow band just below that average.

| | Day | Month | Year |
|---|---|---|---|
| Candles | 5m | 1D | 1W |
| Average the zone hangs from | VWAP | EMA 20 | EMA 50 |
| Uptrend means | Close above VWAP | Close above EMA 20, EMA 20 above EMA 50 | Close above EMA 50, EMA 50 above SMA 200 |
| Zone | Average down to 0.5 ATR below it | Same | Same |
| Stop-loss below the average | 2 ATR | 2 ATR | 3 ATR |
| Target above the average | 3 ATR | 3 ATR | 6 ATR |
| Longest hold | The session's close | 15 trading days | 52 weeks |
| Extra rule | No buying in the first 15 minutes or near the close | | |

If the conditions aren't met, there is no zone, and the page says so.

## Rules for testing it
- The zone comes from finished candles only. A trade can start on the next candle at the earliest.
- Buy at the top of the zone, or at the open if that is already inside it. No trade if the price opens below the zone.
- If a candle reaches both stop and target, count the stop. If it opens beyond the stop, sell at that worse price.
- On the candle of the purchase, count the stop but not the target, as the order of prices inside it is unknown.
- One trade at a time per stock. A trade that is still open doesn't count.
- Costs per trade, buying and selling together, with taxes and slippage: India 0.3% (0.1% within a day), US 0.1% (0.05% within a day). **Rough estimates: check them against real broker charges.**
- The same settings for every stock. Never tune them per stock, as that makes past results look better than they are.

## What the receipt shows
- Number of trades and the period, win rate, average result after costs, worst loss, and all past trades.
- **The comparison with buying at any time** under the same stop, target and longest hold. A win rate alone can flatter a setup that adds nothing.
- Below 20 trades: no win rate for the stock, only its trades and the result for all stocks of that market, labelled as such.

## Trial on the 60 simulated stocks (2026-12-25)
| | Day | Month | Year |
|---|---|---|---|
| History | About 3 months (5,000 candles) | 11 years | 11 years |
| Trades per stock (median) | 127 | 82 | 4 |
| Stocks with under 20 trades | 0 | 0 | 60 |
| Win rate | 36.7% | 47.1% | 55.0% |
| Average result after costs | -0.10% | +0.14% | +5.35% |
| Buying at any time: win rate | 41.3% | 48.3% | 58.1% |
| Buying at any time: average | -0.07% | +0.23% | +6.89% |
| Calculation per stock | 20 ms | 0.3 ms | 0.4 ms |

- The setup did no better than buying at any time. That is expected: the simulated prices are random, so no setup can have a real edge. The numbers test the engine and the screens, not the setup.
- Win rates of single stocks in Month ran from 30% to 62% by chance alone. The receipt has to say how uncertain a result is.

## Changes to the plan
- **No Web Worker or Comlink for now.** The calculation takes 20 ms at most. Look again when the screener tests many stocks at once.
- **Year uses price only.** The mockup's "P/E below its 5-year average" needs the dates on which results were published, which the contract doesn't have.
- **"Done when" for the phase:** every stock shows a zone or says there is none, with a receipt or the reason why there are too few trades.

## Steps
1. Engine and rules in `src/lib/signals`, with tests, including one that no rule looks ahead.
2. Buy zone panel, chart bands, stop-loss and target.
3. Signal receipt and the list of past trades.
4. Plain-language indicators, risk reality check and FOMO check.

Each is its own branch and PR. Glossary, Learn, and Data and methods are updated with each.
