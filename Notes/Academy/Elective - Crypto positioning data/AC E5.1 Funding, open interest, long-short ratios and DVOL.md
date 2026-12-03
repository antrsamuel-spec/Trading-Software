---
tags: [academy, lesson]
lesson: positioning
path: optional
minutes: 9
source: frontend/src/academy/lessons/e4-1-positioning.lesson
---

# E5.1 Funding, open interest, long/short ratios and DVOL

> **In plain words:** Free data on how other crypto traders are positioned, what each number means, and the timing trap the app handles for you.

Up: [[Academy Index]] · Previous: [[AC E4.1 Does this signal predict anything|Does this signal predict anything?]] · Next: [[AC E6.1 Trends, ranges and swing points|Trends, ranges and swing points]]

| | |
|---|---|
| Path | Crypto positioning data · optional · highly relevant |
| Kind | A tool of this app |
| Time | about 9 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson E5.1 · about the Builder and Research tabs |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

> [!abstract]- Words used here
> - **Aggressive**: Trading right now at a price that is already waiting.
> - **Funding**: A regular payment between buyers and sellers of a perpetual future.
> - **Liquidation**: The exchange closes a trader's position because the deposit is used up.
> - **Perpetual**: A futures contract that never ends.
> - **Volatility**: How much the price moves, in either direction.

## What you will learn

1. Data few people use well
2. Funding rate
3. Open interest
4. Long/short ratios and the taker ratio
5. DVOL: crypto's fear index
6. The timing trap, and how the app handles it
7. Using it
8. Check yourself (3 questions)

## Step 1: Data few people use well

Prices tell you what happened. **Positioning data** tells you how other traders are positioned: who is crowded on which side, and how much money is involved. For every Binance perpetual, funding, open interest and long/short ratios are published free (for the major coins back to 2020); Deribit's DVOL covers Bitcoin and Ether. The app collects it, stores it, and makes it available in the builder and the signal lab under **Positioning (crypto)**.

## Step 2: Funding rate

On a perpetual future (lesson [[AC 1.1 What you are trading|What you are trading]]), the **funding rate** keeps the contract's price near the coin's price. The app treats funding as one value per 8 hours. Some coins settle more often, so the app converts them to 8 hours. At each payment:

- if the perpetual trades **above** the coin's price, **longs pay shorts**;
- if it trades **below**, shorts pay longs.

![[fig-funding.svg]]
*Figure: Positive funding: longs pay shorts every 8 hours.*

High, persistent positive funding means many traders are leveraged long and willing to pay to stay that way: a **crowded long side**. Strongly negative funding means crowded shorts. Some traders treat extremes as a warning that the crowded side is vulnerable to a squeeze.

## Step 3: Open interest

**Open interest (OI)** is the number of contracts currently open. Each contract has a long and a short, so OI measures how much money is committed, not which side is winning.

| Price | Open interest | Common reading |
|---|---|---|
| Rising | Rising | New money entering long positions |
| Rising | Falling | Shorts closing (short covering) |
| Falling | Rising | New money entering short positions |
| Falling | Falling | Longs closing (liquidation or profit-taking) |

## Step 4: Long/short ratios and the taker ratio

Binance publishes several ratios every 5 minutes:

- **All accounts long/short**: how many accounts are net long versus net short.
- **Top traders (accounts)** and **top traders (positions)**: the same for Binance's largest accounts, counted by accounts or by position size.
- **Taker buy/sell volume ratio**: aggressive buying versus aggressive selling over the last 5 minutes, the order-flow idea of Phase 3 at a coarser level.

A gap between the crowd and the top traders is a popular idea to study ("smart money versus the crowd").

## Step 5: DVOL: crypto's fear index

**DVOL** from Deribit is the 30-day **implied volatility** of Bitcoin (or Ether) options: how much movement the options market is pricing in, as an annualised percentage. It rises when traders pay up for protection, typically during sell-offs. Comparing implied volatility (DVOL) with realised volatility (what actually happened, lesson [[AC E3.3 ATR and Bollinger Bands|ATR and Bollinger Bands]]) is a classic study.

## Step 6: The timing trap, and how the app handles it

Positioning data is only useful if a bar uses values that were **public before the bar closed**. While building this, the project found that Binance's daily statistics files stamp each value **5 minutes earlier** than the moment it was actually published (finding F-050). Using the stamps as they are would have let every test peek 5 minutes into the future.

The app therefore:

- records for every value when it became known (`known_at`), shifted correctly;
- lets a bar use a value only if it was known **strictly before** the bar's close;
- treats values older than a maximum age as missing rather than carrying them across data gaps (30 minutes for the 5-minute statistics, 9 hours for funding, 3 hours for DVOL).

> [!info] Where each number comes from
> | Data | Source | Frequency | History |
> |---|---|---|---|
> | Funding rate | Binance | every 8 hours | several years |
> | Open interest, long/short ratios, taker ratio | Binance daily statistics files | every 5 minutes | since September 2020 |
> | DVOL | Deribit | hourly | since March 2021 |
>
> Today's statistics come from Binance's live endpoints (its daily file appears the next morning); the app's check script `scripts/verify_alt_data.py` confirmed that both give the same numbers. The first run downloads about a minute of data per year of 5-minute history, then uses the local cache.

## Step 7: Using it

1. **Research tab**: pick BTC 1h over a year and test a positioning indicator, such as the funding rate or the change in open interest. Most such ideas come out as noise (the project's first four did), which is normal.
2. **Builder**: positioning indicators work like any other, for example "Funding rate (% per 8 hours) is above 0.05" as a filter. Each needs its data source, and the app loads only the sources a strategy uses.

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

---

Up: [[Academy Index]] · Previous: [[AC E4.1 Does this signal predict anything|Does this signal predict anything?]] · Next: [[AC E6.1 Trends, ranges and swing points|Trends, ranges and swing points]]
