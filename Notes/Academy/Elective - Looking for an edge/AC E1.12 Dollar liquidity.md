---
tags: [academy, lesson]
lesson: edge-liquidity
path: optional
minutes: 45
source: frontend/src/academy/lessons/e4-12-liquidity.lesson
---

# E1.12 Dollar liquidity

> **In plain words:** "When the Fed prints, coins rise." What is really added up, why the sum hardly moved while the Fed shrank by more than a trillion, why two lines on one chart prove nothing, and what our tests found.

Up: [[Academy Index]] · Previous: [[AC E1.11 Spot and contract|Spot and contract]] · Next: [[AC E1.13 Fear, greed and attention|Fear, greed and attention]]

| | |
|---|---|
| Path | Looking for an edge · optional · essential for this app |
| Kind | A tool of this app |
| Time | about 45 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson E1.12 · about the Terminal and Research window tabs |
| Demonstrations | 0 on the chart, 2 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC E1.2 How much of it is luck|How much of it is luck?]]

> [!abstract]- Words used here
> - **Stop-loss**: An order that closes a losing trade at a set price.

## What you will learn

1. A story with a chart
2. Three parts, one subtraction
3. The part everybody forgets
4. Two lines on one chart
5. When is it known?
6. What we tested
7. How to use it
8. Questions to check yourself
9. In short
10. Check yourself (4 questions)

## Step 1: A story with a chart

You have seen the picture: one line is the Bitcoin price, the other is called **net liquidity**, and they seem to move together. The story: when there is more money in the system, it flows into risky things.

The story may be partly true. The picture does not show it. This lesson gives you the parts, so you can check for yourself.

## Step 2: Three parts, one subtraction

| Part | What it is | What a rise does |
|---|---|---|
| **Securities of the Fed** | Government bonds and mortgage bonds the US central bank holds | Buying them puts money into the system |
| **The Treasury's cash account** | The government's account at the Fed (TGA) | Taxes and new debt fill it: money **leaves** the system |
| **Reverse repo** | Cash that money funds park at the Fed overnight | Parked money is **out** of the system |

$$ \text{net liquidity} = \text{securities} - \text{Treasury cash} - \text{reverse repo} $$

This is a rule of thumb that market commentators use, not a figure of any office. The app adds it up from the figures of the New York Fed and the US Treasury.

> [!example] In the app: BTC LIQ
> The *Show me* button opens the Terminal tab, runs `BTC LIQ` and outlines the part described here.
>
> **The sum today, in words.** The three parts and how much the total changed over four and thirteen weeks.

> [!question] Practice: What is left in the system?
> In the app this gives a new task with new numbers each time.

## Step 3: The part everybody forgets

Look at two days, four years apart, in billions of dollars:

| | End of 2022 | End of 2026 |
|---|---|---|
| Securities of the Fed | 8,054 | 6,369 |
| Treasury's cash | 435 | 906 |
| Reverse repo | 2,216 | 1 |
| **Net** | **5,403** | **5,462** |

The Fed's holdings fell by almost **1.7 trillion** dollars, which was called "quantitative tightening" in every newspaper. The net figure **rose** a little: the money parked in reverse repo, 2.2 trillion, came back and filled the hole.

![[fig-liq-parts.svg]]
*Figure: The same two days as bars. What the Fed took away, the reverse repo gave back.*

Now the reverse repo is nearly empty. It cannot fill the next hole. That is a statement about the plumbing that the figures support. What it means for prices they do not say.

> [!example] In the app: BTC LIQ
> The *Show me* button opens the Terminal tab, runs `BTC LIQ` and outlines the part described here.
>
> **The history of the sum.** The figures are drawn from the day each could be used, not the day it describes.

## Step 4: Two lines on one chart

Take two series that have nothing to do with each other, each drifting upwards. Plot them on two axes, choose the scales, and they "follow each other". The correlation of the **levels** can be 0.9. The correlation of the **changes**, week by week, is about zero.

![[fig-levels-trap.svg]]
*Figure: Two series drawn with random numbers, independent of each other. Both drift upwards, so they look related.*

This is why the app measures the **change** of liquidity and asks what the price did **afterwards**.

> [!example] Exercise: Levels against changes
> Write two functions. `correlation(a, b)`: the correlation of two lists of numbers. `changes(a)`: the differences from each value to the next.
>
> Start from:
> ```python
> import numpy as np
>
> def correlation(a, b):
>     raise NotImplementedError("Replace this line with your code")
>
> def changes(a):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def correlation(a, b):
>     return float(np.corrcoef(a, b)[0, 1])
>
> def changes(a):
>     return np.diff(np.asarray(a, dtype=float))
> ```

## Step 5: When is it known?

The Fed's holdings are of a Wednesday and appear on Thursday. The Treasury's cash is of one day and appears on the next business day. To be safe, the app uses both from the **third** business day after their date, and the reverse repo of a day from the next day. A little late costs little; too early would read the future.

## Step 6: What we tested

Written down before looking: ten coins together, daily candles from September 2023 to 25 December 2026. A case is one coin on one day.

| Condition | Held | Cases | Difference to any moment | Chance does this | Unseen part, after costs |
|---|---|---|---|---|---|
| Liquidity up more than 1 % in four weeks | 5 days | 950 | −0.381 % | 57 in 100 | +0.980 % |
| Liquidity down more than 1 % | 5 days | 790 | +0.767 % | 31 in 100 | −0.971 % |
| Treasury's cash up more than 50 bn | 5 days | 910 | +0.876 % | 19 in 100 | −0.730 % |
| Treasury's cash down more than 50 bn | 5 days | 850 | −0.535 % | 43 in 100 | +1.049 % |
| Liquidity up more than 1 % in four weeks | 20 days | 350 | −0.639 % | 76 in 100 | +5.655 % |
| Liquidity down more than 1 % | 20 days | 350 | −0.395 % | 81 in 100 | −7.046 % |
| Treasury's cash up more than 50 bn | 20 days | 380 | +0.994 % | 55 in 100 | −6.325 % |
| Treasury's cash down more than 50 bn | 20 days | 310 | −0.369 % | 86 in 100 | +4.499 % |

**Difference** is the change of the price after the condition minus the change after any day. **After costs** is what a trade made on the last 30 % of the time, in the direction the first 70 % had suggested.

**Nothing passed.** Every result stays within what chance does. Over five days all four point the **opposite** way from the story: prices did a little worse after liquidity rose and after the Treasury's account fell, and a little better after the reverse. That is not evidence against the story either; it is noise. The large numbers in the last column over 20 days come from a few months of one market, seen through ten coins that move together.

What this does not test: longer holding times of months, other countries' central banks, or liquidity together with a second condition.

## Step 7: How to use it

1. As **weather**: is the money tide coming in or going out? Nothing more exact than that.
2. Never as the reason for a trade with a stop of two percent. The figures are weekly.
3. If somebody shows you two lines on one chart, ask for the changes.

> [!warning] Careful
> The sum is a rule of thumb. Banks, money funds, other countries and the Treasury's own plans move money in ways three figures cannot show.

## Step 8: Questions to check yourself

1. The Fed's holdings are unchanged, the Treasury raises 200 billion in new debt and leaves it in its account. What happens to net liquidity?
2. Why can net liquidity stay flat while the Fed sells 1 trillion?
3. A post shows a correlation of 0.92 between net liquidity and a coin since 2020. What do you ask?

> [!info] Answers
> 1. It **falls by 200 billion**: the money moved from the market into the government's account.
> 2. When the same amount leaves the reverse repo (or the Treasury spends from its account).
> 3. Whether it is of the levels or of the changes, which period was chosen, and whether it held after the chart was posted.

## Step 9: In short

- Net liquidity = the Fed's securities − the Treasury's cash − the reverse repo. A rule of thumb, calculated by the app.
- The reverse repo returned about as much as the Fed took away from 2022 to 2026; it is now nearly empty.
- Two rising lines look related whether they are or not. Compare changes, and what came afterwards.
- In our tests no liquidity condition told more than chance about the next days.

## Check yourself

**1. The Treasury's account at the Fed rises by 100 billion. What happens to net liquidity?**

- A. It falls by 100 billion
- B. It rises by 100 billion
- C. Nothing, the money stays at the Fed

> [!success]- Answer
> **A. It falls by 100 billion** Money in that account is out of the market's hands.

**2. Why did net liquidity barely change while the Fed shrank its holdings by well over a trillion?**

- A. Because the figures are wrong
- B. Because the money parked in reverse repo came back into the system
- C. Because the Treasury stopped borrowing

> [!success]- Answer
> **B. Because the money parked in reverse repo came back into the system** The reverse repo fell from more than two trillion to almost nothing.

**3. Two series that both rise show a correlation of 0.9 in their levels. What does that prove?**

- A. That one drives the other
- B. That they will keep moving together
- C. Very little: two unrelated rising series do the same

> [!success]- Answer
> **C. Very little: two unrelated rising series do the same** Correlate the changes, or better, test what followed.

**4. From when may a test use the Fed's holdings of a Wednesday?**

- A. From that Wednesday's close
- B. Only days later, once they were published; the app waits until the third business day
- C. From the next month

> [!success]- Answer
> **B. Only days later, once they were published; the app waits until the third business day** Earlier would read the future.

---

Up: [[Academy Index]] · Previous: [[AC E1.11 Spot and contract|Spot and contract]] · Next: [[AC E1.13 Fear, greed and attention|Fear, greed and attention]]
