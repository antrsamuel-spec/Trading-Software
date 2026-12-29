---
tags: [academy, lesson]
lesson: positioning
path: required
minutes: 15
source: frontend/src/academy/lessons/p5-08-positioning.lesson
---

# 5.8 Positioning: funding, open interest, ratios and DVOL

> **In plain words:** What each number measures, when it becomes known, how to turn it into an idea that can fail, and the traps.

Up: [[Academy Index]] · Previous: [[AC 5.7 VWAP, the average price paid|VWAP, the average price paid]] · Next: [[AC 5.9 Options gamma levels (estimates)|Options gamma levels (estimates)]]

| | |
|---|---|
| Path | Phase 5 · Reading markets and trade setups · required, in order |
| Kind | A tool of this app |
| Time | about 15 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 5.8 · about the Builder window and Research window tabs |
| Demonstrations | 0 on the chart, 1 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 1.1 What you are trading|What you are trading]] and [[AC 3.17 Putting it together - one move, read from start to finish|Putting it together: one move, read from start to finish]]

> [!abstract]- Words used here
> - **Aggressive**: Trading right now at a price that is already waiting.
> - **Leverage**: Position size divided by the deposit for it.
> - **Squeeze**: A very quiet stretch, or traders forced to buy back (the lesson says which).
> - **Funding**: A regular payment between buyers and sellers of a perpetual future.
> - **Liquidation**: The exchange closes a trader's position because the deposit is used up.
> - **Perpetual**: A futures contract that never ends.
> - **Volatility**: How much the price moves, in either direction.

## What you will learn

1. Data few people use well
2. Why it is different
3. Funding rate
4. Open interest
5. Long/short ratios and the taker ratio
6. DVOL: crypto's fear index
7. The timing trap, and how the app handles it
8. The raw number, its change, or its z-score?
9. Five ideas, written so they can fail
10. Traps
11. Check yourself (6 questions)

## Step 1: Data few people use well

Prices tell you what happened. **Positioning data** tells you how other traders are positioned: who is crowded on which side, and how much money is involved. For every Binance perpetual, funding, open interest and long/short ratios are published free (for the major coins back to 2020); Deribit's DVOL covers Bitcoin and Ether. The app collects it, stores it, and makes it available in the builder and the signal lab under **Positioning (crypto)**.

## Step 2: Why it is different

Order flow lasts seconds to minutes. Positioning lasts **hours to days**. That gives you two advantages: the cost matters less, and you do not need to be fast.

The disadvantage: extremes are rare. One year may hold only a handful.

## Step 3: Funding rate

On a perpetual future (lesson [[AC 1.1 What you are trading|What you are trading]]), the **funding rate** keeps the contract's price near the coin's price. The app treats funding as one value per 8 hours. Some coins settle more often, so the app converts them to 8 hours. At each payment:

- if the perpetual trades **above** the coin's price, **longs pay shorts**;
- if it trades **below**, shorts pay longs.

![[fig-funding.svg]]
*Figure: Positive funding: longs pay shorts every 8 hours.*

High, persistent positive funding means many traders are leveraged long and willing to pay to stay that way: a **crowded long side**. Strongly negative funding means crowded shorts. Some traders treat extremes as a warning that the crowded side is vulnerable to a squeeze.

## Step 4: Open interest

**Open interest (OI)** is the number of contracts currently open. Each contract has a long and a short, so OI measures how much money is committed, not which side is winning.

| Price | Open interest | Common reading |
|---|---|---|
| Rising | Rising | New money entering long positions |
| Rising | Falling | Shorts closing (short covering) |
| Falling | Rising | New money entering short positions |
| Falling | Falling | Longs closing (liquidation or profit-taking) |

## Step 5: Long/short ratios and the taker ratio

Binance publishes several ratios every 5 minutes:

- **All accounts long/short**: how many accounts are net long versus net short.
- **Top traders (accounts)** and **top traders (positions)**: the same for Binance's largest accounts, counted by accounts or by position size.
- **Taker buy/sell volume ratio**: aggressive buying versus aggressive selling over the last 5 minutes, the order-flow idea of Phase 3 at a coarser level.

A gap between the crowd and the top traders is a popular idea to study ("smart money versus the crowd").

## Step 6: DVOL: crypto's fear index

**DVOL** from Deribit is the 30-day **implied volatility** of Bitcoin (or Ether) options: how much movement the options market is pricing in, as an annualised percentage. It rises when traders pay up for protection, typically during sell-offs. Comparing implied volatility (DVOL) with realised volatility (what actually happened, lesson [[AC 5.3 ATR and Bollinger Bands|ATR and Bollinger Bands]]) is a classic study.

## Step 7: The timing trap, and how the app handles it

Positioning data is only useful if a bar uses values that were **public before the bar closed**. Binance publishes each value some minutes **after** the moment it describes. On top of that, the files of 1 October to 15 November 2026 carry stamps 5 minutes **too early** (findings F-050 and F-091). Using the stamps as they are would let a test peek into the future. The app therefore counts every value as known 5 minutes after it was measured.

The app therefore:

- records for every value when it became known (`known_at`), shifted correctly;
- lets a bar use a value only if it was known **strictly before** the bar's close;
- treats values that are too old as **missing**, so a rule that uses them is simply not true:

| In the app | What it measures | New value every | Too old after |
|---|---|---|---|
| Funding rate | What one side pays the other to hold | 8 hours (some coins more often) | 9 hours |
| Open interest | How many contracts exist | 5 minutes | 30 minutes |
| All accounts: long/short ratio | Accounts long versus short | 5 minutes | 30 minutes |
| Top traders: accounts, positions | The same for large accounts | 5 minutes | 30 minutes |
| Taker buy/sell volume ratio | Aggressive buying versus selling | 5 minutes | 30 minutes |
| DVOL (BTC, ETH) | Movement priced in by options | 1 hour | 3 hours |

> [!info] Where each number comes from
> | Data | Source | Frequency | History |
> |---|---|---|---|
> | Funding rate | Binance | every 8 hours | several years |
> | Open interest, long/short ratios, taker ratio | Binance daily statistics files | every 5 minutes | since September 2020 |
> | DVOL | Deribit | hourly | since March 2021 |
>
> Today's statistics come from Binance's live endpoints (its daily file appears the next morning); the app's check script `scripts/verify_alt_data.py` confirmed that both give the same numbers. The first run downloads about a minute of data per year of 5-minute history, then uses the local cache.
>
> For longer tests, keep a coin in the desktop function `HIST`: rules that use only open interest and funding then run over up to six years on candles of 1 hour or longer. The ratios stay limited to about three years per test.

## Step 8: The raw number, its change, or its z-score?

Most numbers come in several forms. Choosing the right one matters more than the number itself.

| Form | Answers | Example |
|---|---|---|
| Raw | How high is it? | Funding rate |
| Change over N bars | Is it moving? | Open interest change % |
| **z-score** over N bars | Is this unusual **for now**? | Open interest z-score |

A **z-score** says how far a value is from its recent average, measured in typical swings. +2 is unusually high. −2 is unusually low. Use it when "normal" changes over the years, as it does for open interest.

**N matters.** On 5-minute bars, 288 bars are one day. On 1-hour bars, 288 bars are 12 days. The same number means something else on another timeframe.

> [!question] Practice: How unusual is it?
> In the app this gives a new task with new numbers each time.

## Step 9: Five ideas, written so they can fail

1. **Crowded longs.** Funding z-score above 2, then lower returns over the next 24 hours.
2. **Fuel.** Open interest z-score above 2 **and** price flat, then a larger move than usual, in either direction.
3. **Squeeze.** Price up and open interest down over 12 bars, then the rise fades.
4. **Large versus all.** `Top traders vs crowd` high, then higher returns.
5. **Fear too high.** `Implied minus realised volatility` high, then a calmer market than options expected.

Idea 2 is about the **size** of the move, not its direction. The Research window measures direction, so it cannot confirm idea 2. Choose a test that fits the question.

> [!example] In the app: Research window tab
> The *Show me* button opens the Research window tab and outlines the part described here.
>
> Type funding, open interest, long/short or DVOL to find these numbers.

## Step 10: Traps

- **Every long has a short.** A long/short ratio counts **accounts**. Many small longs can stand against a few huge shorts.
- **Funding is a price.** High funding often comes **with** a rising market and can stay for weeks.
- **Few independent events.** Ten candles in a row with extreme funding are one event, not ten.
- **One exchange.** These numbers are Binance's. DVOL is Deribit's.

## Check yourself

**1. Funding has been strongly positive for days. What does that indicate?**

- A. Many traders are leveraged long and paying to stay long: a crowded long side
- B. The price must fall tomorrow
- C. Shorts are paying longs

> [!success]- Answer
> **A. Many traders are leveraged long and paying to stay long: a crowded long side** Positive funding means longs pay shorts. Persistently high funding signals crowding, not a certain reversal.

**2. The price rises while open interest falls. What is the common reading?**

- A. New buyers entering
- B. Short positions being closed (short covering)
- C. Nothing is happening

> [!success]- Answer
> **B. Short positions being closed (short covering)** Falling open interest means positions are closing. Combined with a rising price, shorts buying back is the usual explanation.

**3. Why does the app shift Binance's statistics by 5 minutes?**

- A. To make the charts line up nicely
- B. Binance stamps them 5 minutes before they are published; unshifted, tests would peek into the future
- C. Because of time zones

> [!success]- Answer
> **B. Binance stamps them 5 minutes before they are published; unshifted, tests would peek into the future** A value can only be used once it was public. The shift moves each value to when it actually became known.

**4. On 5-minute bars, how long is 288 bars?**

- A. One day
- B. One hour
- C. Twelve days

> [!success]- Answer
> **A. One day** 288 × 5 minutes = 1,440 minutes, which is 24 hours.

**5. Why use a z-score for open interest?**

- A. It is always positive
- B. It shows whether the value is unusual compared with its recent normal
- C. It predicts direction

> [!success]- Answer
> **B. It shows whether the value is unusual compared with its recent normal** Open interest grows over the years, so a raw "high" value from one year can be low in another.

**6. Funding was extreme for ten candles in a row. How many independent events is that?**

- A. Ten
- B. About one
- C. None

> [!success]- Answer
> **B. About one** They share the same cause and the same following returns.

---

Up: [[Academy Index]] · Previous: [[AC 5.7 VWAP, the average price paid|VWAP, the average price paid]] · Next: [[AC 5.9 Options gamma levels (estimates)|Options gamma levels (estimates)]]
