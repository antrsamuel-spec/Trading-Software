---
tags: [academy, lesson]
lesson: positioning-mastery
path: optional
minutes: 13
source: frontend/src/academy/lessons/m1-10-positioning-mastery.lesson
---

# E1.10 Positioning and gamma: every number and how to use it

> **In plain words:** What each positioning number measures, when it becomes known, how to turn it into a testable idea, and every control of the gamma panel.

Up: [[Academy Index]] · Previous: [[AC E1.1 Where an edge can come from|Where an edge can come from]] · Next: [[AC E1.11 The Research tab - every setting and every result|The Research tab: every setting and every result]]

| | |
|---|---|
| Path | Master the edge tools · optional · essential for this app |
| Kind | A tool of this app |
| Time | about 13 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson E1.10 · about the Research, Builder and Chart tabs |
| Demonstrations | 0 on the chart, 2 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

> [!abstract]- Words used here
> - **Aggressive**: Trading right now at a price that is already waiting.
> - **Funding**: A regular payment between buyers and sellers of a perpetual future.
> - **GEX**: Gamma exposure: how many dollars hedgers would have to trade for a 1 % move (an estimate).
> - **Open interest**: How many contracts are open right now.
> - **Tick**: The smallest step a price can move.
> - **Volatility**: How much the price moves, in either direction.

## What you will learn

1. Why positioning is different
2. Each number and what it can tell you
3. The raw number, its change, or its z-score?
4. Five ideas, written so they can fail
5. Traps
6. The gamma panel: every control
7. Check yourself (4 questions)

## Step 1: Why positioning is different

Order flow lasts seconds to minutes. Positioning lasts **hours to days**. That gives you two advantages: the cost matters less, and you do not need to be fast.

The disadvantage: extremes are rare. One year may hold only a handful.

## Step 2: Each number and what it can tell you

| In the app | What it measures | New value every | Too old after |
|---|---|---|---|
| Funding rate | What one side pays the other to hold | 8 hours (some coins more often) | 9 hours |
| Open interest | How many contracts exist | 5 minutes | 30 minutes |
| All accounts: long/short ratio | Accounts long versus short | 5 minutes | 30 minutes |
| Top traders: accounts, positions | The same for large accounts | 5 minutes | 30 minutes |
| Taker buy/sell volume ratio | Aggressive buying versus selling | 5 minutes | 30 minutes |
| DVOL (BTC, ETH) | Movement priced in by options | 1 hour | 3 hours |

"Too old" values count as **missing**. A rule that uses them is then simply not true.

## Step 3: The raw number, its change, or its z-score?

Most numbers come in several forms. Choosing the right one matters more than the number itself.

| Form | Answers | Example |
|---|---|---|
| Raw | How high is it? | Funding rate |
| Change over N bars | Is it moving? | Open interest change % |
| **z-score** over N bars | Is this unusual **for now**? | Open interest z-score |

A **z-score** says how far a value is from its recent average, measured in typical swings. +2 is unusually high. −2 is unusually low. Use it when "normal" changes over the years, as it does for open interest.

**N matters.** On 5-minute bars, 288 bars are one day. On 1-hour bars, 288 bars are 12 days. The same number means something else on another timeframe.

## Step 4: Five ideas, written so they can fail

1. **Crowded longs.** Funding z-score above 2, then lower returns over the next 24 hours.
2. **Fuel.** Open interest z-score above 2 **and** price flat, then a larger move than usual, in either direction.
3. **Squeeze.** Price up and open interest down over 12 bars, then the rise fades.
4. **Large versus all.** `Top traders vs crowd` high, then higher returns.
5. **Fear too high.** `Implied minus realised volatility` high, then a calmer market than options expected.

Idea 2 is about the **size** of the move, not its direction. The Research tab measures direction, so it cannot confirm idea 2. Choose a test that fits the question.

> [!example] In the app: Research tab
> The *Show me* button opens the Research tab and outlines the part described here.
>
> Type funding, open interest, long/short or DVOL to find these numbers.

## Step 5: Traps

- **Every long has a short.** A long/short ratio counts **accounts**. Many small longs can stand against a few huge shorts.
- **Funding is a price.** High funding often comes **with** a rising market and can stay for weeks.
- **Few independent events.** Ten candles in a row with extreme funding are one event, not ten.
- **One exchange.** These numbers are Binance's. DVOL is Deribit's.

## Step 6: The gamma panel: every control

> [!example] In the app: Chart tab
> The *Show me* button opens the Chart tab (Chart: Candles) and outlines the part described here.
>
> Gamma levels exist for BTC and ETH only. Tick this, and lines appear on the chart with a panel below.

- **Expiries within** (7 to 365 days): which options count. 7 days shows the nearest pressure. 365 days adds slow, distant options.
- **Price used**: the coin's price in the calculation.
- **Total GEX**: dollars that hedgers would have to trade per 1 % move, if the assumption holds.
- **Call wall, put wall**: the strikes with the most call and put gamma.
- **Zero gamma**: where the estimated total changes its sign.
- **Bars**: red to the left for puts, green to the right for calls, one row per strike.
- **Recording**: saved hourly snapshots, for tests later.

> [!warning] Careful
> The whole panel rests on one unproven assumption: that dealers hold the calls and have sold the puts. In crypto this is especially uncertain. If it is wrong, the signs flip.

> [!info] How to find out whether gamma levels matter
> Write down the call wall and put wall once a day at the same time. A week later, check how often the price turned within 0.3 % of a wall. Do the same for prices the same distance away where there is no wall. Compare.
>
> If both behave alike, the walls are decoration. Round numbers are a special trap: strikes **are** round numbers, so compare with other round numbers.

## Check yourself

**1. On 5-minute bars, how long is 288 bars?**

- A. One day
- B. One hour
- C. Twelve days

> [!success]- Answer
> **A. One day** 288 × 5 minutes = 1,440 minutes, which is 24 hours.

**2. Why use a z-score for open interest?**

- A. It is always positive
- B. It shows whether the value is unusual compared with its recent normal
- C. It predicts direction

> [!success]- Answer
> **B. It shows whether the value is unusual compared with its recent normal** Open interest grows over the years, so a raw "high" value from one year can be low in another.

**3. Funding was extreme for ten candles in a row. How many independent events is that?**

- A. Ten
- B. About one
- C. None

> [!success]- Answer
> **B. About one** They share the same cause and the same following returns.

**4. What is the gamma panel's biggest weakness?**

- A. The prices are old
- B. It assumes who holds which options, which nobody can see
- C. It covers only 7 days

> [!success]- Answer
> **B. It assumes who holds which options, which nobody can see** If dealers hold the opposite side, the meaning of every level reverses.

---

Up: [[Academy Index]] · Previous: [[AC E1.1 Where an edge can come from|Where an edge can come from]] · Next: [[AC E1.11 The Research tab - every setting and every result|The Research tab: every setting and every result]]
