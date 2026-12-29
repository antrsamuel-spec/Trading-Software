---
tags: [academy, lesson]
lesson: practice-plan
path: required
minutes: 10
source: frontend/src/academy/lessons/p7-07-practice-plan.lesson
---

# 7.7 Your practice plan: from watching to proof

> **In plain words:** A six-week plan, a simple logbook, and how many examples you need before you may believe something.

Up: [[Academy Index]] · Previous: [[AC 7.6 The working day of a trader|The working day of a trader]] · Next: [[AC 7.8 When the exchange is the risk|When the exchange is the risk]]

| | |
|---|---|
| Path | Phase 7 · Working as a trader · required, in order |
| Kind | General trading knowledge |
| Time | about 10 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 7.7 · about the Chart window, Research window and News window tabs |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 7.6 The working day of a trader|The working day of a trader]]

> [!abstract]- Words used here
> - **Baseline**: What happens anyway, without your idea. You compare with it.
> - **Bid**: A waiting order to buy.
> - **Footprint**: A candle that shows what was bought and sold at each price.
> - **Spread**: The gap between the highest bid and the lowest ask.
> - **Stop-loss**: An order that closes a losing trade at a set price.

## What you will learn

1. Why practice needs a logbook
2. Week 1: know the tools
3. Week 2: learn what normal looks like
4. Weeks 3 and 4: one pattern only
5. Week 5: count
6. Week 6: test what can be tested
7. Add the costs
8. Rules that protect you
9. Check yourself (4 questions)

## Step 1: Why practice needs a logbook

Your memory keeps the exciting examples. A logbook keeps **all** of them. That is the whole difference between a feeling and evidence.

Use a spreadsheet or an Obsidian note. One line per example:

| Column | Example |
|---|---|
| Date and time (UTC) | 2026-12-05 14:32 |
| Market | BTC |
| Pattern (from your fixed list) | Held level |
| What I saw | $3 million bid, 4 touches |
| Prediction, written first | Up 0.10 % before down 0.10 %, within 15 minutes |
| Result | Down 0.10 % first |
| Right? | No |

Write the prediction **before** the result. Never delete a line.

## Step 2: Week 1: know the tools

Go through [[AC 3.2 What happens inside the order book|What happens inside the order book]], [[AC 3.4 The orderbook (DOM) - every button and number|The orderbook (DOM): every button and number]], [[AC 3.6 The heatmap and the Orderbook profile - every button and colour|The heatmap and the Orderbook profile: every button and colour]] and [[AC 3.13 The footprint - every button and number|The footprint: every button and number]] with the app open. Change every setting once and say what changed.

**Goal:** you can explain each number without looking it up.

## Step 3: Week 2: learn what normal looks like

Three times a day, at the same hours, write down spread, trades per second, the dollars traded in the last minute and the largest waiting order nearby.

**Goal:** you know what "unusual" means, in numbers.

## Step 4: Weeks 3 and 4: one pattern only

Choose **one** pattern with a rule a friend could apply. Log every example, also the boring ones.

**Goal:** at least 50 examples, better 100.

## Step 5: Week 5: count

Compare your hits with the baseline: what happens at random moments with the same rule?

| Examples | Hits that a fair coin gives 95 % of the time |
|---|---|
| 20 | 6 to 14 |
| 50 | 18 to 32 |
| 100 | 40 to 60 |
| 400 | 180 to 220 |

Inside the range: no evidence. Outside: interesting, so check it on **new** examples.

## Step 6: Week 6: test what can be tested

- Footprint and positioning ideas: Research window, then Backtest ([[AC 6.2 Signal research - does this number predict anything|Signal research: does this number predict anything?]], [[AC 6.7 The Backtest window - every setting and what it changes|The Backtest window: every setting and what it changes]]).
- Orderbook and heatmap ideas: only your logbook. There is no free history.
- News reactions: log the time of the alert, the move so far and the move after it ([[AC 4.10 News and sudden moves|News and sudden moves]]).

## Step 7: Add the costs

A pattern that wins 55 % of the time with equal wins and losses of 0.10 %:

- Average before costs: 0.55 × 0.10 − 0.45 × 0.10 = **+0.01 %**
- Costs in and out: **−0.10 %**
- Result: **−0.09 % per trade**

It is right more often than wrong, and it still loses. To pay 0.10 % in costs with equal wins and losses of 0.50 %, you need to be right **60 %** of the time.

> [!info] The formula
> With wins and losses of the same size **m** and cost **c**, the break-even win rate is
>
> **(1 + c ÷ m) ÷ 2**
>
> | Move m | Cost c | Break-even win rate |
> |---|---|---|
> | 0.10 % | 0.10 % | 100 % |
> | 0.20 % | 0.10 % | 75 % |
> | 0.50 % | 0.10 % | 60 % |
> | 1.00 % | 0.10 % | 55 % |
> | 2.00 % | 0.10 % | 52.5 % |
>
> This is the strongest argument for larger moves and longer holding times.

## Step 8: Rules that protect you

- No real money during the six weeks.
- Never change a rule in the middle of a count. Start a new count.
- Count every idea you try, including the dropped ones.
- Stop for the day when you catch yourself explaining away a miss.

> [!tip] Tip
> Finding out that a pattern does **not** work is a success. Most traders never find out and keep paying for it.

## Check yourself

**1. You win 55 % with equal wins and losses of 0.10 %, and costs are 0.10 %. Do you make money?**

- A. Yes, more wins than losses
- B. No, you lose about 0.09 % per trade
- C. It breaks even

> [!success]- Answer
> **B. No, you lose about 0.09 % per trade** The edge before costs is only 0.01 %, and the cost is 0.10 %.

**2. 30 of 50 examples were right. Is that evidence?**

- A. Yes, 60 % is clearly above half
- B. No. A fair coin gives 18 to 32 of 50 about 95 % of the time
- C. Yes, if you feel sure

> [!success]- Answer
> **B. No. A fair coin gives 18 to 32 of 50 about 95 % of the time** 30 is inside the range that chance alone produces.

**3. When do you write the prediction?**

- A. Before the result is known
- B. After, when it is clear
- C. Only when you were right

> [!success]- Answer
> **A. Before the result is known** A prediction written afterwards always fits.

**4. What win rate do you need with moves of 1.00 % and costs of 0.10 %?**

- A. 50 %
- B. 55 %
- C. 75 %

> [!success]- Answer
> **B. 55 %** (1 + 0.10 ÷ 1.00) ÷ 2 = 0.55.

---

Up: [[Academy Index]] · Previous: [[AC 7.6 The working day of a trader|The working day of a trader]] · Next: [[AC 7.8 When the exchange is the risk|When the exchange is the risk]]
