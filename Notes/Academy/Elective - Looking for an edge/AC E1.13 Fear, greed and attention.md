---
tags: [academy, lesson]
lesson: edge-mood
path: optional
minutes: 40
source: frontend/src/academy/lessons/e4-13-mood.lesson
---

# E1.13 Fear, greed and attention

> **In plain words:** "Buy when others are fearful." What the fear and greed index is made of, why it mostly repeats the chart, how page views measure attention, and what our tests of the popular rules showed.

Up: [[Academy Index]] · Previous: [[AC E1.12 Dollar liquidity|Dollar liquidity]] · Next: [[AC E1.14 After the test, lock it and wait|After the test, lock it and wait]]

| | |
|---|---|
| Path | Looking for an edge · optional · essential for this app |
| Kind | A tool of this app |
| Time | about 40 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson E1.13 · about the Terminal and Research window tabs |
| Demonstrations | 0 on the chart, 3 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC E1.2 How much of it is luck|How much of it is luck?]]

## What you will learn

1. A number for a mood
2. The old saying
3. Attention
4. When is it known?
5. What we tested
6. How to use it
7. Questions to check yourself
8. In short
9. Check yourself (4 questions)

## Step 1: A number for a mood

Every day alternative.me publishes one number for the crypto market: **0** is extreme fear, **100** extreme greed. It is mixed from how hard the price swings, how strong the rise or fall is, how much is traded, what is written on social media, how large Bitcoin's share is and what people search for.

> [!example] In the app: BTC MOOD
> The *Show me* button opens the Terminal tab, runs `BTC MOOD` and outlines the part described here.
>
> **Today's value, in words.** With the values one and four weeks before, and how often it was this low since 2023.

Look at the ingredients again. Much of the index **is** the price: its swings and its direction. When the price fell hard, the index says fear. That is worth knowing before you expect it to tell you something the chart does not.

![[fig-mood-follows.svg]]
*Figure: A drawing with random numbers: an index built from the price of the last days turns after the price, not before it.*

## Step 2: The old saying

"Be fearful when others are greedy, and greedy when others are fearful." As a rule it reads: buy below 20, sell above 80. That can be tested exactly, so we did. Press a button under the chart to repeat it.

> [!example] In the app: BTC MOOD
> The *Show me* button opens the Terminal tab, runs `BTC MOOD` and outlines the part described here.
>
> **Two buttons.** Each puts its question into the laboratory: what followed, over five days, against any moment.

## Step 3: Attention

A different question: not how people feel, but how many are looking. The app reads how often the article about a market was opened on the English Wikipedia. More readers than usual often means news, a large move, or a story that reaches people who do not follow markets.

The measure compares the last **7 days** with the last **90**:

$$ \text{attention} = \left(\frac{\text{average of 7 days}}{\text{average of 90 days}} - 1\right) \times 100 $$

> [!example] In the app: BTC MOOD
> The *Show me* button opens the Terminal tab, runs `BTC MOOD` and outlines the part described here.
>
> **Views per day, averaged over a week.** The spikes are days of news.

> [!question] Practice: More readers than usual?
> In the app this gives a new task with new numbers each time.

## Step 4: When is it known?

The index of a day is published at its start; the app uses it from 06:00 world time. Wikipedia counts a day after it has ended, sometimes late, so the app uses them **two days** after the day. Weekly averages make that delay matter less.

> [!example] Exercise: The measure of attention
> Write `attention(views, long)`: for each day from the `long`-th on, the average of the last 7 views compared with the average of the last `long`, in percent above (negative: below). Earlier days get `None`. Both averages include the day itself.
>
> Start from:
> ```python
> def attention(views, long):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> def attention(views, long):
>     out = []
>     for i in range(len(views)):
>         if i < long - 1:
>             out.append(None)
>             continue
>         week = views[i - 6:i + 1]
>         all_ = views[i - long + 1:i + 1]
>         out.append((sum(week) / len(week) / (sum(all_) / len(all_)) - 1) * 100)
>     return out
> ```

## Step 5: What we tested

Written down before looking: ten coins together, daily candles from September 2023 to 25 December 2026; for attention, each coin's own article.

| Condition | Held | Cases | Difference to any moment | Chance does this | Unseen part, after costs |
|---|---|---|---|---|---|
| Fear and greed below 20 | 5 days | 310 | −0.121 % | 91 in 100 | −0.751 % |
| the same | 20 days | 120 | −2.776 % | 44 in 100 | −5.819 % |
| Fear and greed above 80 | 5 days | 110 | +5.915 % | 3 in 100 | – |
| the same | 20 days | 50 | +2.265 % | 76 in 100 | – |
| Up more than 20 points in a week | 5 days | 180 | −2.637 % | 13 in 100 | +1.658 % |
| Down more than 20 points in a week | 5 days | 230 | +0.877 % | 58 in 100 | −3.479 % |
| Views more than 50 % above their 90-day average | 5 days | 167 | +1.655 % | 23 in 100 | −2.705 % |
| Views more than 100 % above | 5 days | 65 | +2.356 % | 20 in 100 | −3.695 % |
| Views more than 30 % below | 5 days | 328 | +0.440 % | 65 in 100 | +0.335 % |

**Nothing passed.** Buying after extreme fear did no better than buying on any day. Extreme greed looks spectacular over five days, +5.9 %, which chance reaches only 3 times in 100, and it is the opposite of the old saying. But its 110 cases are **11 days** times ten coins, from five short periods of 2024 and January 2025, all in a strong rise, and none in the part held back. We asked 17 questions; with that many, one result this rare turns up by luck in about four tries of ten. The app marks it "too few cases".

Attention showed the same: more readers than usual were followed by slightly better days than usual, within chance, and in the held-back part by worse ones.

## Step 6: How to use it

1. As a **thermometer**: how crowded is the mood, is anybody paying attention?
2. As a **filter** to test together with a rule of your own, not alone.
3. When the index says fear, ask what in the price made it so.

> [!warning] Careful
> The index is one company's recipe and can be changed by it. Page views of an article can jump for reasons that have nothing to do with the market, such as a film or a scandal.

## Step 7: Questions to check yourself

1. The index reads 12 after a week of falling prices. What have you learned that the chart did not show?
2. Views of the week: 30,000 a day; average of 90 days: 20,000. What is the measure?
3. A test of "greed above 80" looks very good and rests on 11 days of one rising market. What do you conclude?

> [!info] Answers
> 1. Perhaps the social and search part; the rest repeats the price.
> 2. (30,000 / 20,000 − 1) × 100 = **+50 %**.
> 3. Nothing yet. So few separate moments from one market phase cannot show a rule; write it down and test it on later data.

## Step 8: In short

- The fear and greed index is largely made from the price itself.
- Page views measure attention, not opinion; they jump with news.
- Both are used by the app only once they could be known.
- In our tests no extreme of mood or attention told more than chance.

## Check yourself

**1. What is the fear and greed index largely built from?**

- A. Measures of the price and trading itself, plus social media and searches
- B. A vote of professional traders only
- C. The interest rates of central banks

> [!success]- Answer
> **A. Measures of the price and trading itself, plus social media and searches** So it often repeats what the chart shows.

**2. The index is 85. What does our test say follows?**

- A. A fall within five days
- B. A rise within five days, proven
- C. Nothing that can be trusted: the good-looking result rests on a handful of days of one rise

> [!success]- Answer
> **C. Nothing that can be trusted: the good-looking result rests on a handful of days of one rise** Eleven days in five short periods, none in the held-back part.

**3. Views of an article doubled this week. What do you know?**

- A. More people are looking than usual; why, and what follows, is open
- B. The price will rise
- C. Big investors are buying

> [!success]- Answer
> **A. More people are looking than usual; why, and what follows, is open** Attention is not a direction.

**4. From when does the app use a day's page views?**

- A. The moment the day begins
- B. Two days after the day
- C. One month later

> [!success]- Answer
> **B. Two days after the day** Counts arrive after a day has ended, sometimes late.

---

Up: [[Academy Index]] · Previous: [[AC E1.12 Dollar liquidity|Dollar liquidity]] · Next: [[AC E1.14 After the test, lock it and wait|After the test, lock it and wait]]
