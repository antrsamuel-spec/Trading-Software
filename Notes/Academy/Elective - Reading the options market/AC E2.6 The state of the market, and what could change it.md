---
tags: [academy, lesson]
lesson: gamma-state
path: optional
minutes: 32
source: frontend/src/academy/lessons/e1-6-gamma-state.lesson
---

# E2.6 The state of the market, and what could change it

> **In plain words:** Read the gamma curve, the four states, the next expiries and the conditions for a held price, and keep your own statistics.

Up: [[Academy Index]] · Previous: [[AC E2.5 Who pays for what - option trades as they happen|Who pays for what: option trades as they happen]] · Next: [[AC E2.7 The expected range on your chart|The expected range on your chart]]

| | |
|---|---|
| Path | Reading the options market · optional · highly relevant |
| Kind | A tool of this app |
| Time | about 32 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson E2.6 · about the Terminal tab |
| Demonstrations | 0 on the chart, 4 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC E2.3 The gamma field, and the replay of a day|The gamma field, and the replay of a day]], [[AC E2.4 Vanna and charm - when time and volatility move the hedge|Vanna and charm: when time and volatility move the hedge]] and [[AC E2.5 Who pays for what - option trades as they happen|Who pays for what: option trades as they happen]]

> [!abstract]- Words used here
> - **Stop-loss**: An order that closes a losing trade at a set price.
> - **Volatility**: How much the price moves, in either direction.
> - **Strike**: The fixed price in an option.
> - **Expiry**: The moment at which an option ends.
> - **Zero gamma**: The price at which hedging is thought to change from calming to driving.
> - **Net gamma**: The gamma of all strikes together: what firms trade when the price moves by 1 %.

## What you will learn

1. One page for one question
2. The curve
3. Four states
4. What is open, and what is new
5. Can a strike hold the price?
6. Your own statistics
7. What we counted: rising fear
8. Questions to check yourself
9. In short
10. Check yourself (5 questions)

## Step 1: One page for one question

In which state is the market, and what could change it? `RGM` collects what the last lessons showed, and adds the record of the past days.

> [!example] In the app: BTC RGM
> The *Show me* button opens the Terminal tab, runs `BTC RGM` and outlines the part described here.
>
> Net gamma if the price were somewhere else. Where the line crosses zero, the state changes.

## Step 2: The curve

![[fig-gamma-curve.svg]]
*Figure: The line of today, and the line after the next expiry has gone.*

- **Where are you on it?** On top of a hill, every move meets resistance. At its foot, a move that goes on meets less and less.
- **How steep is it below you?** A line that falls quickly means: a drop of a few percent is enough to turn the state around.
- **What does the next expiry take away?** Compare with the dashed line.
- **What changed since yesterday?** The grey line appears once the app has recorded a day.

## Step 3: Four states

The table next to the curve combines two questions: do firms calm the price or drive it, and is volatility rising?

| | Volatility steady or falling | Volatility rising |
|---|---|---|
| **Firms calm the price** | Held | Held, but tense |
| **Firms drive the price** | Free | Feeding itself |

"Feeding itself" is the uncomfortable one: a fall makes firms sell, options get more expensive, and that makes firms sell more. The words describe how such markets *usually* are described. They are no forecast, and the field can change within the hour.

## Step 4: What is open, and what is new

> [!example] In the app: BTC RGM
> The *Show me* button opens the Terminal tab, runs `BTC RGM` and outlines the part described here.
>
> Left, what firms have from all open options. Next to it, what the trades of the past 24 hours added or took away.

The first column rests on the assumption about who holds what. The second is observed: the exchange says who started each trade, and the firms are taken to be on the other side. If both columns disagree in their sign day after day, trust the assumption less.

## Step 5: Can a strike hold the price?

People say that a price gets "pinned" to a strike before an expiry. The page lists the five conditions that are named for this and checks them.

> [!example] In the app: BTC RGM
> The *Show me* button opens the Terminal tab, runs `BTC RGM` and outlines the part described here.
>
> Each condition with today's number. A tick means it is met now.

| Condition | Why it would matter |
|---|---|
| Less than a day is left | Gamma close to the end is largest |
| One strike has a quarter of its gamma | Otherwise the pull is spread over many strikes |
| The price is less than 1 % away | Gamma works only close to the strike |
| Firms own the options there | Only then do they trade against moves |
| The price moves less than expected | Something is already holding it, or nobody is pushing |

All five met does not mean that it happens. It means that this is a case worth writing down.

## Step 6: Your own statistics

> [!example] In the app: BTC RGM
> The *Show me* button opens the Terminal tab, runs `BTC RGM` and outlines the part described here.
>
> What the app wrote down: net gamma, price and zero gamma over the past days. Press Keep recording at the top, and it fills up while the app is open.

After five recorded days, a chart compares the net gamma at the start of each day with how far the price moved. When does such a comparison mean something?

> 30 days that began with calming gamma moved 3.1 % on average, 12 with driving gamma 4.4 %. The difference is 1.3 points. But single days scatter by about 2 points, so the uncertainty of the difference is √(2² ÷ 30 + 2² ÷ 12) = **0.68**. 1.3 ÷ 0.68 = 1.9. That is close, and still not beyond luck ([[AC 6.9 The statistics you need|The statistics you need]]).

And if it does become clear, ask once more: driving gamma mostly appears when the price has *fallen*, and falling markets are wilder anyway. Compare days with the same fall, or you measure the fall and call it gamma.

## Step 7: What we counted: rising fear

One part of the state can be tested over years, because the volatility index has a long history: whether volatility rose. From 2022 to 2026, each day was sorted by how the index had moved **the day before**, and its range was measured in expected moves.

| | Index rose 3 points or more | Index fell 3 or more | All days |
|---|---|---|---|
| Bitcoin: range of the day, in expected moves | **1.80** | 1.30 | 1.42 |
| Bitcoin: closed more than one move away | 27 % | 14 % | 20 % |
| Ether: range, in expected moves | **1.95** | 1.46 | 1.55 |
| Ether: closed more than one move away | 32 % | 21 % | 22 % |

The expected move already uses the higher index. The day was still wilder than that. After a jump in fear, plan for larger swings than the options say: smaller positions, wider stops ([[AC 4.3 Stops, targets and R|Stops, targets and R]]). It says nothing about the direction.

This is about volatility alone. Whether calming or driving gamma adds anything cannot be tested over past years, only in your own record.

> [!example] Exercise: Is the difference more than luck?
> Write `apart(a, b)`: the difference of the two averages divided by its uncertainty, `sqrt(va/na + vb/nb)`, where `v` is the variance of each list with `n - 1` in the denominator. Each list has at least two values.
>
> Start from:
> ```python
> def apart(a, b):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> def apart(a, b):
>     def stats(x):
>         mean = sum(x) / len(x)
>         return mean, sum((v - mean) ** 2 for v in x) / (len(x) - 1), len(x)
>     ma, va, na = stats(a)
>     mb, vb, nb = stats(b)
>     return (ma - mb) / (va / na + vb / nb) ** 0.5
> ```

## Step 8: Questions to check yourself

1. The index rose 4 points yesterday. What would you change today, and what not?
2. 20 days of driving gamma moved 4.0 % on average, 20 calm days 3.0 %, each with a scatter of 2.5 points. How many uncertainties apart?
3. Why is comparing days with the same fall fairer?

> [!info] Answers
> 1. Expect larger swings, so size smaller. Nothing about buying or selling.
> 2. 1.0 / √(6.25/20 + 6.25/20) = **1.3**: not enough to call.
> 3. Because falls make both driving gamma and wild days: comparing like with like leaves only gamma's share.

## Step 9: In short

- Two questions give four states: calm or drive, volatility rising or not.
- After the index jumped, days were wilder than even the higher index expected.
- Gamma's own share can only be judged from a record kept from now on.

## Check yourself

**1. The curve is far above zero at the price and drops below zero 2 % lower. What does this say?**

- A. The price will fall by 2 %
- B. The hold is strong here, and gone after a small fall
- C. The options end in two days

> [!success]- Answer
> **B. The hold is strong here, and gone after a small fall** The curve describes other prices, not other times.

**2. All five conditions for a held price are met. What is the right conclusion?**

- A. It is a case worth recording, not a certainty
- B. The price must end at the strike
- C. Trading is forbidden until the expiry

> [!success]- Answer
> **A. It is a case worth recording, not a certainty** How often it happens is what your record should tell you.

**3. The state is "Free". Which sentence fits?**

- A. Nothing can happen
- B. Firms sell into every rise
- C. Nothing holds the price, and options do not get more expensive

> [!success]- Answer
> **C. Nothing holds the price, and options do not get more expensive** Firms drive the price in this state, while volatility is not rising.

**4. Days with driving gamma moved more. Why is that not yet proof that gamma moved them?**

- A. Gamma cannot be measured
- B. Such days often follow a fall, and falling markets are wilder anyway
- C. There are too many days

> [!success]- Answer
> **B. Such days often follow a fall, and falling markets are wilder anyway** A third cause can move both. Compare like with like.

**5. What makes the second column of "What the firms have" more trustworthy than the first?**

- A. It is larger
- B. It covers more years
- C. The side that started each trade is reported, not assumed

> [!success]- Answer
> **C. The side that started each trade is reported, not assumed** The exchange publishes who took the price.

---

Up: [[Academy Index]] · Previous: [[AC E2.5 Who pays for what - option trades as they happen|Who pays for what: option trades as they happen]] · Next: [[AC E2.7 The expected range on your chart|The expected range on your chart]]
