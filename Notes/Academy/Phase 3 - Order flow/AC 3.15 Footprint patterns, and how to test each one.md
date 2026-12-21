---
tags: [academy, lesson]
lesson: footprint-playbook
path: required
minutes: 13
source: frontend/src/academy/lessons/p3-15-footprint-playbook.lesson
---

# 3.15 Footprint patterns, and how to test each one

> **In plain words:** Six footprint patterns, what each can and cannot mean, and the exact indicator to test it with.

Up: [[Academy Index]] · Previous: [[AC 3.14 Heavy absorption, and how to judge it|Heavy absorption, and how to judge it]] · Next: [[AC 3.16 The trade list - speed, size and rhythm|The trade list: speed, size and rhythm]]

| | |
|---|---|
| Path | Phase 3 · Order flow · required, in order |
| Kind | General trading knowledge |
| Time | about 13 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 3.15 · about the Chart, Research and Builder tabs |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 3.14 Heavy absorption, and how to judge it|Heavy absorption, and how to judge it]], [[AC 3.9 Delta and cumulative delta|Delta and cumulative delta]] and [[AC 3.10 Imbalances and stacked imbalances|Imbalances and stacked imbalances]]

> [!abstract]- Words used here
> - **Absorption**: Waiting orders take in heavy aggressive trading, and the price does not move on.
> - **Aggressive**: Trading right now at a price that is already waiting.
> - **Ask**: A waiting order to sell.
> - **Delta**: Coins bought aggressively minus coins sold aggressively.
> - **Imbalance**: One side is much bigger than the other. In a footprint: at least 3 times.
> - **Point of control (POC)**: The price row where the most was traded.
> - **Stop-loss**: An order that closes a losing trade at a set price.
> - **t-statistic**: How large a result is compared with what luck produces.
> - **Volatility**: How much the price moves, in either direction.

## What you will learn

1. Effort and result
2. Pattern 1: absorption
3. Pattern 2: stacked imbalances
4. Pattern 3: delta divergence
5. Pattern 4: a point of control far from the close
6. Pattern 5: the running delta and the price part ways
7. Pattern 6: an exhausted end
8. One worked example
9. Check yourself (4 questions)

## Step 1: Effort and result

Ask two questions about every candle:

- **Effort**: how much was traded, and which side was in a hurry (delta)?
- **Result**: how far did the price move?

| Effort | Result | Reads as |
|---|---|---|
| Strong buying | Price up | Buyers pushed, and it worked |
| Strong buying | Price flat or down | Someone sold into it (absorption) |
| Little buying | Price up | Sellers stepped away |
| Strong both ways | Price flat | A fight without a winner |

The second and third lines are what a normal candle hides.

## Step 2: Pattern 1: absorption

**Look for:** large volume and strong delta in the rows at the very top or bottom, and a close away from that end. How to judge one by its numbers: [[AC 3.14 Heavy absorption, and how to judge it|Heavy absorption, and how to judge it]].

**Idea:** a patient trader took everything, so the push ran out of force.

**Other explanation:** the push is only resting and continues in the next candle.

**Test with:** `Heavy absorption` at the low or the high, for example at or above 2.5.

## Step 3: Pattern 2: stacked imbalances

How a stack is counted: [[AC 3.10 Imbalances and stacked imbalances|Imbalances and stacked imbalances]]. Here the question is what it is **worth**.

**Idea A:** aggressive traders are in control, so follow them.
**Idea B:** they are late, so expect a pullback.

Both stories sound convincing. Only a test can choose.

**Test with:** `Stacked buy imbalances` and `Stacked sell imbalances`, which give the length of the longest stack.

## Step 4: Pattern 3: delta divergence

The basics are in [[AC 3.9 Delta and cumulative delta|Delta and cumulative delta]].

**Look for:** a new high in price while delta is negative.

**Idea:** the high was made without aggressive buyers.

**Other explanation:** waiting sellers were removed, which is also a kind of strength.

**Test with:** the example strategy Delta divergence, or the Builder: high above the previous high **and** delta below 0.

## Step 5: Pattern 4: a point of control far from the close

**Look for:** most volume near the bottom, but a close near the top.

**Idea:** traders who sold low are losing and may have to buy back.

**Other explanation:** nothing special. Price simply left a busy area.

**Test with:** `Close minus point of control`. Divide it by a volatility measure in your mind: $50 is a lot on a calm day and nothing on a wild one.

## Step 6: Pattern 5: the running delta and the price part ways

**Look for:** the running delta falls for an hour while the price does not.

**Idea:** patient buyers absorb the selling.

**Other explanation:** traders on this exchange are hedging something they hold elsewhere.

**Test with:** `Cumulative delta change over N bars` and compare with the price change over the same bars.

## Step 7: Pattern 6: an exhausted end

**Look for:** at the top of a rise, the volume in the last rows gets smaller and smaller.

**Idea:** nobody wants to buy higher.

**Other explanation:** few trades at the extreme are **normal**. Every candle's end is thin, because the price spent little time there.

**Test with:** this app has no indicator for it. Note it by hand, or leave it.

## Step 8: One worked example

You believe: "After strong aggressive buying, the next hour is better than usual."

1. **Number:** `Net aggressive share of volume over N bars`, N = 10, on 5-minute candles.
2. **Prediction, written first:** the highest bucket is followed by higher returns over 12 bars (one hour).
3. **Test:** Research tab, 14 days, 5 buckets ([[AC 6.2 Signal research - does this number predict anything|Signal research: does this number predict anything?]]).
4. **Judge:** same direction on unseen data? Larger than costs? Required t reached?
5. **If it fails:** stop. Do not change N until it works. That is how luck gets in.

> [!warning] Careful
> Order-flow tests here use at most 14 days, because every trade is needed. That is little data. A good result over 14 days is a reason to collect more, and no reason to trade yet.

> [!info] Why delta and price move together but do not predict
> Aggressive buying and a rising price are nearly the same event seen from two sides. So a strong link **within** a candle is expected and cannot be traded: by the time you know the delta, the price has already moved.
>
> The question that matters is always about the **next** candle. Make sure every chart you study has the cause on the left and the result on the right.

## Check yourself

**1. Strong buying, but the candle closes lower. What is this called?**

- A. A stack
- B. Absorption
- C. A sweep

> [!success]- Answer
> **B. Absorption** Buyers were aggressive, and someone sold everything to them without letting the price rise.

**2. A row shows 60 bought. What must the row below show for a buy imbalance?**

- A. At least 180 sold
- B. At most 20 sold
- C. Exactly 60 sold

> [!success]- Answer
> **B. At most 20 sold** 60 must be at least 3 times the sold volume one row lower, so that volume may be at most 20.

**3. Delta and price move strongly together within a candle. Can you trade that?**

- A. Yes, it is a strong link
- B. No. You know the delta only after the price has moved
- C. Only with large orders

> [!success]- Answer
> **B. No. You know the delta only after the price has moved** A link in the same candle explains the move. Trading needs a link to the next one.

**4. Your test fails with N = 10. What should you do?**

- A. Try N from 1 to 50 and keep the best
- B. Record the failure and move on
- C. Remove the costs

> [!success]- Answer
> **B. Record the failure and move on** Trying many values until one works finds luck. If you do try more, count every attempt.

---

Up: [[Academy Index]] · Previous: [[AC 3.14 Heavy absorption, and how to judge it|Heavy absorption, and how to judge it]] · Next: [[AC 3.16 The trade list - speed, size and rhythm|The trade list: speed, size and rhythm]]
