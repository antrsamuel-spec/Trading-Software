---
tags: [academy, lesson]
lesson: tape-mastery
path: required
minutes: 9
source: frontend/src/academy/lessons/p3-14-tape-mastery.lesson
---

# 3.14 The trade list: speed, size and rhythm

> **In plain words:** How to read the stream of trades without drowning in it, and what large trades do and do not tell you.

Up: [[Academy Index]] · Previous: [[AC 3.13 Footprint patterns, and how to test each one|Footprint patterns, and how to test each one]] · Next: [[AC 3.15 Putting it together - one move, read from start to finish|Putting it together: one move, read from start to finish]]

| | |
|---|---|
| Path | Phase 3 · Order flow · required, in order |
| Kind | A tool of this app |
| Time | about 9 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 3.14 · about the Chart tab |
| Demonstrations | 0 on the chart, 3 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 3.4 The order ladder (DOM) - every button and number|The order ladder (DOM): every button and number]]

> [!abstract]- Words used here
> - **Absorption**: Waiting orders take in heavy aggressive trading, and the price does not move on.
> - **Aggressive**: Trading right now at a price that is already waiting.
> - **Ask**: A waiting order to sell.

## What you will learn

1. Three things to listen for
2. Speed
3. Size
4. One big order, many small entries
5. Rhythm with two kinds of candles
6. Buying and selling are about haste
7. A 10-minute drill
8. Check yourself (3 questions)

## Step 1: Three things to listen for

The trade list is also called the **tape**. Do not try to read each line. Listen for three things:

1. **Speed**: trades per second.
2. **Size**: how large single entries are.
3. **Side**: more green or more red.

> [!example] In the app: Chart tab
> The *Show me* button opens the Chart tab (Chart: Live screen (ladder + trades)) and outlines the part described here.
>
> The last minute in one line: dollars bought, dollars sold, trades per second.

## Step 2: Speed

Find out what is **normal** first. Write down trades per second at the same time on five quiet days. "High" means clearly more than that.

| Speed | Price | Reads as |
|---|---|---|
| High | Moving | Something is happening |
| High | Not moving | Absorption, or a fight |
| Low | Moving | Few orders in the way |
| Low | Not moving | Nothing to do |

Speed changes with the hour. Compare 15:00 with 15:00, not with 04:00.

## Step 3: Size

> [!example] In the app: Chart tab
> The *Show me* button opens the Chart tab (Chart: Live screen (ladder + trades)) and outlines the part described here.
>
> Entries of $100,000 or more are highlighted.

A large entry means one aggressive order took a lot **at one price**. It does not tell you:

- whether it opens a position or **closes** one,
- whether it is a bet or a **hedge** for something elsewhere,
- whether the same person is doing the opposite on another exchange.

Better than the size is the **reaction**. A $500,000 buy that does not lift the price met a seller at least as large.

## Step 4: One big order, many small entries

Large traders usually split their orders. Signs of one program at work:

- the same size again and again,
- a steady beat, such as every 2 seconds,
- always the same side.

These are hints. Different people can create the same picture by chance.

## Step 5: Rhythm with two kinds of candles

1. Choose **5 seconds**. You see when things happen.
2. Choose **200 trades**. You see how much was needed.

If ten 200-trade candles go sideways within one minute, a lot of effort had no result. On the 5-second candles the same minute looks boring.

> [!example] In the app: Chart tab
> The *Show me* button opens the Chart tab (Chart: Live screen (ladder + trades)) and outlines the part described here.
>
> Switch between seconds and trades and compare the same few minutes.

## Step 6: Buying and selling are about haste

Green does not mean "someone bought", because someone also sold. It means the **buyer** was in a hurry and paid the ask.

A fund buying patiently with limit orders appears in **red**, because others sell to it. Strong red and a steady price can therefore be a patient buyer.

> [!info] What "Last minute" adds up
> The line takes every trade of the last 60 seconds, adds the coins bought and sold, and turns them into dollars with the **latest** price. After a sudden move the dollars are slightly off, because the trades happened at other prices. Trades per second is the number of entries divided by 60, even if the screen has been open for less than a minute.

## Step 7: A 10-minute drill

1. Open the live screen on Bitcoin with 5-second candles.
2. For five minutes, say aloud which side is more aggressive, and then check the Last minute line.
3. For five minutes, hide trades below $50,000. After each large trade, note whether the price moved in its direction in the next 30 seconds.
4. Count. If the result is near half and half, you learned that large trades alone do not predict the next 30 seconds.

## Check yourself

**1. Strong red on the tape, but the price holds steady. Which explanation fits?**

- A. A patient buyer is taking what aggressive sellers offer
- B. Nobody is buying
- C. The data is wrong

> [!success]- Answer
> **A. A patient buyer is taking what aggressive sellers offer** Every red trade has a buyer too. If the price holds, that buyer is absorbing.

**2. A $500,000 trade appears in green. What do you know?**

- A. Someone is betting on a rise
- B. Someone in a hurry bought that much at the ask. Their reason is unknown
- C. The price will rise

> [!success]- Answer
> **B. Someone in a hurry bought that much at the ask. Their reason is unknown** It may close a short position or hedge something else.

**3. Why compare speed only with the same hour on other days?**

- A. Fees change during the day
- B. Normal activity differs a lot from hour to hour
- C. The app resets every hour

> [!success]- Answer
> **B. Normal activity differs a lot from hour to hour** A busy hour always looks fast next to a quiet one.

---

Up: [[Academy Index]] · Previous: [[AC 3.13 Footprint patterns, and how to test each one|Footprint patterns, and how to test each one]] · Next: [[AC 3.15 Putting it together - one move, read from start to finish|Putting it together: one move, read from start to finish]]
