---
tags: [academy, lesson]
lesson: edge-other
path: optional
minutes: 40
source: frontend/src/academy/lessons/e4-9-other.lesson
---

# E1.9 Another market as a condition

> **In plain words:** "Only buy while Bitcoin is strong." "When Bitcoin jumps, the others follow." How to put a second market into a rule, what such a rule can and cannot do, and what our own test of the two best known versions showed.

Up: [[Academy Index]] · Previous: [[AC E1.8 One idea, from the first look to the last test|One idea, from the first look to the last test]] · Next: [[AC E1.10 Who holds the futures|Who holds the futures]]

| | |
|---|---|
| Path | Looking for an edge · optional · essential for this app |
| Kind | A tool of this app |
| Time | about 40 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson E1.9 · about the Research window and Terminal tabs |
| Demonstrations | 0 on the chart, 1 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC E1.2 How much of it is luck|How much of it is luck?]] and [[AC E1.5 Who moves first|Who moves first?]]

> [!abstract]- Words used here
> - **Profit factor**: All money won, divided by all money lost.

## What you will learn

1. Two different questions in one sentence
2. Which candle is meant
3. What we tested
4. Building one yourself
5. Questions to check yourself
6. In short
7. Check yourself (4 questions)

## Step 1: Two different questions in one sentence

Almost every trader of small coins watches Bitcoin. The sentence "Bitcoin decides" can mean two very different things:

1. **A trigger.** Bitcoin jumps, and I buy the small coin because it has not moved yet. This needs the other market to come **first**.
2. **A filter.** My rule is the same as before, but I use it only while Bitcoin is above its average. This needs no lead at all. It only needs the weather to matter.

The first is a race against computers. The second can be tested calmly. Both can now be written as rules, in the Builder and in the laboratory.

> [!example] In the app: Research window tab
> The *Show me* button opens the Research window tab and outlines the part described here.
>
> **Choose "Another market".** In the list of measures, the group of that name holds five of them. Each asks for a market: type BTC, ETH, XAU or any other the app knows.

| Measure | Answers | A typical rule |
|---|---|---|
| Another market: change % | What did it just do? | BTC change over 1 candle above 1 |
| Another market: % above its average | Is its weather good or bad? | BTC above its 200-candle average: above 0 |
| Ahead of another market | Which of the two is stronger? | this one ahead of BTC over 24 candles: above 0 |
| Link with another market | Do they move together at all? | link with BTC over 100 candles: above 0.7 |
| Distance from another market | Is the pair stretched? | distance below −2 |

## Step 2: Which candle is meant

This is the part that decides whether a test is honest. The rule is checked at the **close** of a candle. At that moment the candle of the other market has closed too, so its value may be used. The order is filled at the **next opening**.

What may *not* happen is that the test reads a candle of the other market that ends later. The app loads the second market over the same window with the same candle length, puts its closing price next to yours, and the look-ahead check turns that price round as well when it tries to catch a peeking rule.

![[fig-other-same.svg]]
*Figure: Most of the answer comes in the same candle. A rule only gets what is left in the candles after the close.*

That picture is the reason why "Bitcoin jumped, buy the others" disappoints. In the lesson *Who moves first?* we measured it: the coins move **with** Bitcoin, within the same minute. By the time the hourly candle closes, the news is old.

> [!question] Practice: Which one was stronger?
> In the app this gives a new task with new numbers each time.

## Step 3: What we tested

We wrote the questions down before loading any data: eleven coins, two years of hourly candles to 25 December 2026, all tested together, with chance measured by sliding the cases along the prices.

| After | Held | Cases | Difference to any moment | Chance does this | Unseen part, after costs |
|---|---|---|---|---|---|
| Bitcoin up more than 1 % in an hour | 1 hour | 4,015 | +0.060 % | 11 in 100 | −0.054 % |
| the same | 12 hours | 2,838 | +0.147 % | 30 in 100 | −0.572 % |
| Bitcoin down more than 1 % in an hour | 1 hour | 4,444 | −0.029 % | 41 in 100 | −0.046 % |
| the same | 12 hours | 2,981 | +0.049 % | 73 in 100 | −0.052 % |
| Bitcoin above its 200-hour average | 24 hours | 4,389 | +0.003 % | 97 in 100 | −0.348 % |
| Bitcoin below its 200-hour average | 24 hours | 4,807 | −0.143 % | 18 in 100 | +0.218 % |

**Difference** is the change of the price after the condition minus the change after any hour. **After costs** is what a trade made, on the last 30 % of the time, in the direction the first 70 % had suggested.

**Nothing passed.** After Bitcoin rose more than 1 % in an hour, the other coins did 0.06 % better in the next hour than in any hour. Chance does as much 11 times in 100, and after costs the trade lost. The filter did nothing either: with Bitcoin above its 200-hour average, the day after was the same as after any hour. Below the average it was 0.14 % worse, which chance reaches 18 times in 100. The one gain after costs in the last row comes from a difference that chance explains, so it is no evidence.

This does not say that no rule with a second market can work. It says that the two most repeated versions, taken alone, did not.

> [!warning] Careful
> A filter that helps in a test may only have learned the last two years. If Bitcoin fell for one long stretch and your rule bought nothing in it, the filter "worked" once. Count such stretches, not trades.

## Step 4: Building one yourself

1. Start with a rule you understand, and test it **without** the other market first.
2. Add one filter. Not three: every filter is one more idea tried, and the bar rises with each.
3. Look at the unseen part, and at the table by year and quarter. A filter that helps in one quarter only has found that quarter.
4. Ask whether the filtered rule makes **more per trade**, not only whether it trades less.

> [!example] Exercise: What followed the other market's move
> Write `after(other, own, threshold, hold)`. `other` and `own` are closing prices of the two markets, candle by candle. A case is a candle at whose close the other market's change since the candle before is above `threshold` (in percent). You buy your market at the close of that candle and sell `hold` candles later. Return the list of results in percent. A case too near the end to be sold is left out.
>
> Start from:
> ```python
> def after(other, own, threshold, hold):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> def after(other, own, threshold, hold):
>     out = []
>     for t in range(1, len(own) - hold):
>         if (other[t] / other[t - 1] - 1) * 100 > threshold:
>             out.append((own[t + hold] / own[t] - 1) * 100)
>     return out
> ```

## Step 5: Questions to check yourself

1. Your rule says "BTC change over 1 candle above 2" on daily candles. When do you buy?
2. A coin's link with Bitcoin is 0.9. Does that mean Bitcoin leads it?
3. A filter removes 60 % of the trades and the profit factor rises from 1.0 to 1.3. What would you look at next?

> [!info] Answers
> 1. At the opening after the daily close at which Bitcoin's close was more than 2 % above the close before, that is at the start of the next day (00:00 world time).
> 2. No. A link says they move at the same time. Leading means one says something about the **next** candle of the other.
> 3. The unseen part, the number of trades left (are there enough?), and whether the gain comes from one long stretch of the calendar.

## Step 6: In short

- A second market can be a **trigger** (it must come first) or a **filter** (it only has to matter). They are different ideas.
- Related markets move within the same candle, so a trigger is usually late.
- The rule reads the other market at the close of the same candle and buys at the next opening.
- Test without the filter first, then add one, and look at the part of the data the rule has not seen.

## Check yourself

**1. "Buy while Bitcoin is above its 200-candle average" uses Bitcoin as what?**

- A. A filter: it says when the rest of the rule may act
- B. A trigger: the small coin must follow within a minute
- C. A second position in the portfolio

> [!success]- Answer
> **A. A filter: it says when the rest of the rule may act** A filter needs no lead. It only has to describe conditions in which the rule does better or worse.

**2. Your rule reads "BTC change over 1 candle above 1" on hourly candles. At what price does the test buy?**

- A. At the price at which Bitcoin started to rise
- B. At the close of the hour before
- C. At the next opening after the hour in which Bitcoin rose

> [!success]- Answer
> **C. At the next opening after the hour in which Bitcoin rose** The rule is checked when the candle has closed, and the order is filled after that.

**3. Two markets have a link of 0.9. What follows from that alone?**

- A. The first one leads the second
- B. They move together at the same time; nothing is said about who comes first
- C. Buying both halves the risk

> [!success]- Answer
> **B. They move together at the same time; nothing is said about who comes first** A link is measured within the same candle. A lead needs the next candle, and two markets this alike are close to one bet.

**4. A filter cuts the trades by two thirds and the test looks better. What is the most important next question?**

- A. Does it hold in the part of the data it was not chosen on, with enough trades left?
- B. Can a second and third filter make it better still?
- C. Is the chart of profits smooth?

> [!success]- Answer
> **A. Does it hold in the part of the data it was not chosen on, with enough trades left?** Fewer trades and a nicer number are easy to get by luck.

---

Up: [[Academy Index]] · Previous: [[AC E1.8 One idea, from the first look to the last test|One idea, from the first look to the last test]] · Next: [[AC E1.10 Who holds the futures|Who holds the futures]]
