---
tags: [academy, lesson]
lesson: signal-lab
path: optional
minutes: 10
source: frontend/src/academy/lessons/e3-1-signal-lab.lesson
---

# E4.1 Does this signal predict anything?

> **In plain words:** The Research tab tests one number at a time for predictive value, in-sample and on unseen data, and compares it with trading costs.

Up: [[Academy Index]] · Previous: [[AC E3.4 VWAP, the average price paid|VWAP, the average price paid]] · Next: [[AC E5.1 Funding, open interest, long-short ratios and DVOL|Funding, open interest, long/short ratios and DVOL]]

| | |
|---|---|
| Path | Signal lab · optional · essential for this app |
| Kind | A tool of this app |
| Time | about 10 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson E4.1 · about the Research tab |
| Demonstrations | 0 on the chart, 3 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

> [!abstract]- Words used here
> - **Ask**: A waiting order to sell.
> - **bp (basis point)**: 0.01 %.
> - **Edge**: A reason why your trades should earn money on average, after costs.
> - **Funding**: A regular payment between buyers and sellers of a perpetual future.
> - **In-sample**: The older data used to choose or build something.
> - **Open interest**: How many contracts are open right now.
> - **Slippage**: The difference between the price you wanted and the price you got.
> - **Spread**: The gap between the highest bid and the lowest ask.
> - **Stop-loss**: An order that closes a losing trade at a set price.
> - **Tick**: The smallest step a price can move.
> - **t-statistic**: How large a result is compared with what luck produces.
> - **Volatility**: How much the price moves, in either direction.

## What you will learn

1. Ask before you build
2. How it works
3. Reading the results
4. The verdict
5. Every test raises the bar
6. Check yourself (3 questions)

## Step 1: Ask before you build

Building and testing a full strategy takes time, and its result mixes many choices: entries, exits, stops, sizing. The **signal lab** (the Research tab) asks a simpler question first:

**When this number was high (or low), what happened to the price next?**

If the honest answer is "nothing you could trade", you have saved yourself the strategy. If the answer is promising, the lab drafts a strategy for you.

## Step 2: How it works

1. **Pick a market and a long window**, for example BTC, 1-hour bars, 365 days. Longer windows give more reliable answers.
2. **Pick one signal**: any indicator from the builder catalogue, including order flow and positioning data.
3. The lab measures, for every bar, the **forward return**: from the next bar's open to the open h bars later, exactly the way the backtester would trade it.
4. It splits history into an **in-sample** part and a later **unseen** part (the last 30% by default).
5. It sorts bars into **buckets** by the signal's value (quintiles by default: the lowest fifth, the next fifth and so on), with the bucket edges set on in-sample data only.
6. It shows the average forward return of each bucket, in-sample and unseen.

![[fig-buckets.svg]]
*Figure: If the same shape appears in-sample and on unseen data, and the spread is bigger than costs, the signal may be worth building on.*

> [!example] In the app: Research tab
> The *Show me* button opens the Research tab and outlines the part described here.
>
> Step 2: the signal. Type to search, exactly like in the builder.

> [!example] In the app: Research tab
> The *Show me* button opens the Research tab and outlines the part described here.
>
> Step 3: horizons (how many bars ahead to measure), buckets, the size of the unseen part, and the count of signals tried so far.

## Step 3: Reading the results

- **IC** (information coefficient): the rank correlation between the signal and the next return. 0 means none. In markets, an IC of 0.05 is already notable; 0.1 is rare.
- **Top − bottom unseen (bp)**: the return of the highest bucket minus the lowest, on unseen data, in basis points (1 bp = 0.01%). This is roughly what a long-short rule on the signal would have made per trade before costs.
- **How fast the effect fades**: the IC at each horizon. An effect that only exists at 1 bar is mostly too fast to trade after costs.
- **By hour of day**: whether the effect is concentrated in certain hours.
- **Stability**: the IC week by week. A signal that only worked in two weeks out of fifty is not stable.

## Step 4: The verdict

The lab sums it up in one of four verdicts:

| Verdict | Meaning |
|---|---|
| **Promising** | Significant in-sample after correcting for the number of signals tried, the same direction on unseen data, and a spread larger than one round trip of costs |
| **Real but smaller than costs** | Consistent, but the spread would not pay for trading it; maybe useful as a filter |
| **Unstable** | Significant in-sample but it reverses or vanishes on unseen data |
| **Noise** | Not distinguishable from chance |

**Use in a strategy** turns a promising signal into a first draft in the Builder.

> [!example] In the app: Research tab
> The *Show me* button opens the Research tab and outlines the part described here.
>
> Step 4: test the signal. Results, the verdict and the charts appear below.

## Step 5: Every test raises the bar

The lab counts the signals you have tried (in this browser) and raises the significance bar with each one, because among many tries one will look good by luck (lesson [[AC 5.5 The statistics you need|The statistics you need]]). If you tried other signals elsewhere, add them. **Reset count** starts a new research question.

> [!info] The first honest results
> When the lab was built, the first four BTC ideas tested (funding rate, implied minus realised volatility, change in open interest, and top traders versus the crowd; 1-hour bars, one year) all came out as **noise**. That is normal and useful: most ideas fail, and the lab's job is to say so quickly and cheaply, before any time goes into building and optimising a strategy around them.
>
> Technical details for the curious: the IC is a Spearman rank correlation; its t-statistic uses only non-overlapping observations (every h-th bar for horizon h); significance is corrected with Bonferroni for the number of signals tried; costs are one round trip of commission and one tick of slippage each way, expressed in basis points of the median price.

## Check yourself

**1. Why are the bucket edges set on in-sample data only?**

- A. So that the unseen part's results never use information from the unseen part
- B. Because unseen data has no values
- C. To make the buckets equal in size

> [!success]- Answer
> **A. So that the unseen part's results never use information from the unseen part** Computing the edges on all data would let the unseen part influence its own grouping, a subtle form of look-ahead.

**2. A signal has a consistent effect, but the top-minus-bottom spread is 3 bp and a round trip costs 10 bp. What is the verdict?**

- A. Promising
- B. Real but smaller than costs
- C. Noise

> [!success]- Answer
> **B. Real but smaller than costs** The effect may be real, but trading it would cost more than it earns. It might still help as a filter.

**3. You have tested 12 signals today. What happens to the bar for the 13th?**

- A. It stays the same
- B. It rises, because with many tries one is likely to look good by luck
- C. It falls

> [!success]- Answer
> **B. It rises, because with many tries one is likely to look good by luck** The lab corrects for multiple testing: the more signals tried, the stronger a result must be.

---

Up: [[Academy Index]] · Previous: [[AC E3.4 VWAP, the average price paid|VWAP, the average price paid]] · Next: [[AC E5.1 Funding, open interest, long-short ratios and DVOL|Funding, open interest, long/short ratios and DVOL]]
