---
tags: [academy, lesson]
lesson: heatmap-reading
path: required
minutes: 11
source: frontend/src/academy/lessons/p3-07-heatmap-reading.lesson
---

# 3.7 Reading the heatmap: what orders really did

> **In plain words:** How to tell filled, pulled, moved and refilled orders apart, and how to turn what you see into a number.

Up: [[Academy Index]] · Previous: [[AC 3.6 The heatmap and the Orderbook profile - every button and colour|The heatmap and the Orderbook profile: every button and colour]] · Next: [[AC 3.8 Reading a footprint chart|Reading a footprint chart]]

| | |
|---|---|
| Path | Phase 3 · Order flow · required, in order |
| Kind | General trading knowledge |
| Time | about 11 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 3.7 · about the Chart window tab |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 3.6 The heatmap and the Orderbook profile - every button and colour|The heatmap and the Orderbook profile: every button and colour]]

> [!abstract]- Words used here
> - **Aggressive**: Trading right now at a price that is already waiting.

## What you will learn

1. The four endings of a bright line
2. Filled: a battle you can measure
3. Held: absorption seen from the side
4. Pulled and moved: orders that run with the price
5. Thin areas
6. Where the two views disagree
7. Turn it into a number
8. Check yourself (4 questions)

## Step 1: The four endings of a bright line

Every bright line ends one day. How it ends is the information.

| Ending | Price arrived? | Circles there? | What happened |
|---|---|---|---|
| **Filled** | Yes | Yes, many | Aggressive traders used it up |
| **Pulled** | No | No | Cancelled before it could trade |
| **Moved** | No | No | Vanishes and appears again at another price |
| **Held** | Yes | Yes | Still bright after the price leaves |

Always check the **circles**. Without trades at that price, nothing was filled.

## Step 2: Filled: a battle you can measure

The price reaches the line. Circles of the attacking colour pile up, and the line gets darker.

Hover before and after and write down the dollars. If $4 million was waiting and only $1 million traded while the line vanished, then about $3 million was **cancelled**. The line looked like a wall, but most of it ran away.

> [!question] Practice: How much was cancelled?
> In the app this gives a new task with new numbers each time.

## Step 3: Held: absorption seen from the side

The price pushes into a bright line again and again. Circles pile up, but the line stays bright. New orders keep replacing the ones that trade.

What you can say: **at least as much was added as was traded.**
What you cannot say: that it will keep holding.

## Step 4: Pulled and moved: orders that run with the price

- A line that keeps its **distance** from the price is usually a program following it. It is not support.
- Lines that vanish **as the price comes near** are weak.
- Many lines vanishing **at once** often come just before news, or when one large trading program switches off.

## Step 5: Thin areas

Dark space between the price and the next bright line means little is waiting there. A push can travel through it quickly.

That does not say a push will come. It only says **if** one comes, the first part may be fast.

## Step 6: Where the two views disagree

Use them together:

1. With the **Orderbook profile** on your candles, find prices where large orders sat for a long time.
2. Open the **Heatmap** when the price comes near.
3. Watch which of the four endings you get.

A level with a long history that is also **held** is stronger evidence than one bright flash.

> [!tip] Tip
> Set Rows to x10 first to find the zones. Then switch to Finest to see whether a zone is one price or many.

## Step 7: Turn it into a number

Feelings cannot be tested. Counts can. Choose a rule you can apply the same way each time, for example:

- **Level**: at least $2 million within one x10 row, bright for at least 5 minutes.
- **Touch**: the price comes within one row of it.
- **Result after 5 minutes**: bounced by 0.10 % or more, broke through by 0.10 % or more, or neither.

After 100 touches, count. If bounces and breaks are about equal, the level told you nothing. That is a valuable answer.

> [!info] Comparing with a fair baseline
> Prices often bounce a little anyway. So also write down the result after touches of **random** prices, such as round numbers where nothing was waiting. Only the **difference** between real levels and random prices is information.
>
> With 100 touches, a bounce rate between about 40 % and 60 % is what a fair coin produces about 95 % of the time. You need a result clearly outside that range, and it has to hold on new touches too.

> [!warning] Careful
> This app cannot backtest heatmap levels. There is no free history of the full book. Anything you believe about them rests on your own notes ([[AC 7.7 Your practice plan - from watching to proof|Your practice plan: from watching to proof]]).

## Check yourself

**1. $4 million was waiting. The line is gone, and $1 million traded there. What happened to the rest?**

- A. It was filled too
- B. About $3 million was cancelled
- C. It is still there but invisible

> [!success]- Answer
> **B. About $3 million was cancelled** Only trades can fill an order. What did not trade was taken away.

**2. A bright line always stays about $50 below the price, moving with it. How strong is it as support?**

- A. Very strong, because it is always there
- B. Weak. It looks like a program keeping its distance
- C. It will be filled soon

> [!success]- Answer
> **B. Weak. It looks like a program keeping its distance** Support means staying when the price arrives. This one never lets the price arrive.

**3. 54 of 100 touches bounced. What does that tell you?**

- A. The level works
- B. Nothing clear. A fair coin gives 40 to 60 out of 100 about 95 % of the time
- C. The level attracts the price

> [!success]- Answer
> **B. Nothing clear. A fair coin gives 40 to 60 out of 100 about 95 % of the time** 54 is well inside what chance alone produces.

**4. Why should you also record touches of random prices?**

- A. To know how often prices bounce anyway
- B. To have more data
- C. To find new levels

> [!success]- Answer
> **A. To know how often prices bounce anyway** Only the difference from the normal bounce rate is information.

---

Up: [[Academy Index]] · Previous: [[AC 3.6 The heatmap and the Orderbook profile - every button and colour|The heatmap and the Orderbook profile: every button and colour]] · Next: [[AC 3.8 Reading a footprint chart|Reading a footprint chart]]
