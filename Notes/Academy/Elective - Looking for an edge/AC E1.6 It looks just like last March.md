---
tags: [academy, lesson]
lesson: edge-like
path: optional
minutes: 40
source: frontend/src/academy/lessons/e4-6-like.lesson
---

# E1.6 It looks just like last March

> **In plain words:** Old charts laid over new ones convince everybody. How to search for similar times without cheating, what 14,628 honest tries gave, why every pattern has a twin, and the one thing such a search is good for.

Up: [[Academy Index]] · Previous: [[AC E1.5 Who moves first|Who moves first?]] · Next: [[AC E1.7 Two markets that belong together|Two markets that belong together]]

| | |
|---|---|
| Path | Looking for an edge · optional · essential for this app |
| Kind | A tool of this app |
| Time | about 40 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson E1.6 · about the Terminal tab |
| Demonstrations | 0 on the chart, 3 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC E1.2 How much of it is luck|How much of it is luck?]]

> [!abstract]- Words used here
> - **ATR**: The average size of recent candles, gaps included.
> - **Stop-loss**: An order that closes a losing trade at a set price.

## What you will learn

1. The most convincing picture there is
2. What does "similar" mean?
3. The honest record
4. Why every pattern has a twin
5. When analogues do work
6. What it is good for
7. How to look at such a picture from now on
8. Do it yourself
9. What research says
10. Work it by hand
11. In short
12. Check yourself (5 questions)

## Step 1: The most convincing picture there is

Somebody lays the chart of today over the chart of March 2024. The two lines are nearly the same, wave by wave. And in March 2024 the price then rose by 30 %.

It is hard to look at such a picture and not believe it. Our eyes are made for it: recognising what we have seen before kept our ancestors alive. Traders call these pictures *fractals* or *analogues*, and they are shared by the thousand.

Three questions decide whether the picture is worth anything:

1. How was the twin found? Out of how many?
2. What happened after **the other** twins, the ones not shown?
3. How often was this method right in the past, when nobody knew the end?

The page `LIKE` answers all three at once.

> [!example] In the app: LIKE
> The *Show me* button opens the Terminal tab, runs `LIKE` and outlines the part described here.
>
> **Not one twin but twenty.** The line up to *now* is the last stretch of your market. After it, in grey, the way of the twenty most similar stretches of the past, and their average.

## Step 2: What does "similar" mean?

A computer needs a definition. Two stretches should count as similar when the **way** of the price looks alike, no matter whether it happened at 20,000 or 90,000 dollars, in a calm or a wild week. So the page takes three steps:

1. **Percent instead of dollars** (exactly: logarithms), counted from the beginning of the stretch.
2. **Divide by the swings of that time.** Take all changes in the stretch, square them, add them up, take the root. A quiet week and a wild week with the same shape now have the same numbers.
3. **Compare point by point** and take the average distance:

$$ d = \sqrt{\frac{1}{L} \sum_{i=1}^{L} \left(a_i - b_i\right)^2} $$

Zero would be exactly the same shape.

By hand, with stretches of four changes. *Now* the price went 100, 102, 101, 104, 106. Old stretch A: 50, 50.5, 50.2, 51, 51.6. Old stretch B: 200, 196, 198, 194, 199.

| | after 1 | after 2 | after 3 | after 4 | distance to now |
|---|---|---|---|---|---|
| Now | 0.48 | 0.24 | 0.95 | 1.41 | |
| A | 0.44 | 0.17 | 0.87 | 1.38 | **0.06** |
| B | −0.51 | −0.25 | −0.77 | −0.13 | 1.28 |

A is a twin, although its price was half as high and its moves half as large. The page does this with 24, 48 or 96 candles, at every possible place in two years of hours (or five years of 4-hour candles, or all days there are), and keeps the best twenty. No two of them may overlap by more than half, or one good place would be counted twenty times.

![[fig-like-fan.svg]]
*Figure: Twenty similar stretches and what followed each of them. A post on social media shows you one of these lines.*

## Step 3: The honest record

Now the important part. The page goes back to about 200 moments in the past, and at each one it does the whole search again, **with only the candles that existed then**. It notes the direction the twenty twins pointed to, and what really happened.

We let it do this for twelve coins and stretches of 24, 48 and 96 candles:

| Candles | Tries | Direction right | "Always up" would have had | Earned per try, before costs |
|---|---|---|---|---|
| 1 hour | 7,272 | **49.8 %** | 48.7 % | +0.01 % |
| 4 hours | 5,448 | **51.8 %** | 47.2 % | +0.06 % |
| 1 day (6 coins) | 1,908 | **51.5 %** | 47.3 % | +1.3 % |

14,628 tries, and the result is a coin. Costs are about 0.12 %. The +1.3 % on daily candles looks large, but these tries last 12 to 48 days, in which coins easily move by 20 or 30 %; right in 51.5 % of the cases is what counts.

In 5 of the 90 combinations the method was better than luck usually gets. Is there something? Luck alone gives 4 or 5 of 90.

> [!example] In the app: LIKE
> The *Show me* button opens the Terminal tab, runs `LIKE` and outlines the part described here.
>
> **How good was the method?** For your market and your setting. **No better than luck** is the normal answer. If it says more, remember that you tried several markets and settings.

> [!question] Practice: How often can luck be right?
> In the app this gives a new task with new numbers each time.

## Step 4: Why every pattern has a twin

But the twins look so alike! Yes. Let us find out how alike they would look **if the past never repeated itself**.

Take the hourly changes of Bitcoin and shuffle them like cards. Every change is still there, but the order is pure chance. In such prices nothing can repeat. Then search for the best twin again:

| Stretch | Best twin, real Bitcoin | Best twin, shuffled Bitcoin |
|---|---|---|
| 24 candles | 0.173 | 0.171 |
| 48 candles | 0.182 | 0.186 |
| 96 candles | 0.183 | 0.190 |

(Average distance in shape; the same for Ether and Solana.) **Shuffled prices have twins that are as good as the real ones**, or very nearly. In 10,000 old stretches there is always one that fits. The picture that convinced you proves only that the archive is large.

And the person who drew it had even more freedom than our page: which coin, which candles, where the stretch begins, how far the old chart is stretched. A hundred thousand tries, one picture.

## Step 5: When analogues do work

The method itself is not foolish. It comes from weather research. Edward Lorenz (1969) searched old weather maps for twins of the present one, to see how quickly two almost equal days drift apart, and so how far ahead weather can be predicted at all.

It works when three things are true:

1. **The future depends mostly on the present state**, not on news from outside.
2. **The state is small.** A pendulum has two numbers. Then a few years of archive contain real twins.
3. **You look only a short way ahead.** Small differences grow.

Farmer and Sidorowich (1987) predicted such systems very well with nearest neighbours. You will do it yourself in the exercise below, with a formula whose curve looks as wild as a share price, and you will be right practically every time.

A price breaks all three rules. It moves *because* of news nobody has yet. Its state is not the last 48 closes but the minds, money and orders of a million people. And whoever finds a real twin trades on it, and so destroys it.

## Step 6: What it is good for

The direction is worth nothing. But look at the **range** of the twenty lines, from the lowest to the highest end. If the twins are honest, the real price should end inside that range about 19 times out of 21, or 90.5 %.

| Candles | Tries | Ended inside the range | An exact range has |
|---|---|---|---|
| 1 hour | 7,272 | **91.2 %** | 90.5 % |
| 4 hours | 5,448 | **91.6 %** | 90.5 % |
| 1 day | 1,908 | **91.0 %** | 90.4 % |

That is as good as it gets. So the page can tell you honestly:

> I do not know where the price will be tomorrow. But nine times out of ten it was inside this range.

Use it like this:

- **Is my target realistic?** A target outside the whole range was reached less than once in twenty times on that side, within that time.
- **Is my stop too close?** If half of the grey lines pass through your stop on their way, you will be stopped out by ordinary movement.
- **How wrong can it go?** The worst line is a good picture of a bad day, though not of the worst day ever.

To be fair: a simple measure does this about as well. The size of the coming move was linked by 0.22 with the size of the twins, and by 0.22 with the plain swings of the last 48 hours (the average range, `ATR`). The page shows the same thing as a picture, and that is easier to believe in than a number.

> [!example] In the app: LIKE
> The *Show me* button opens the Terminal tab, runs `LIKE` and outlines the part described here.
>
> **The twenty, one by one.** Date, difference in shape, what followed. Look at how much they disagree. If somebody shows you one of them, ask for the other nineteen.

## Step 7: How to look at such a picture from now on

| Ask | Because |
|---|---|
| Where are the other matches? | One is a story, twenty are a sample |
| How many charts did you go through? | Every pattern has a twin somewhere |
| Where does the old stretch begin, and why there? | The start is chosen so that it fits |
| How often did this work before, with the end covered up? | The only question that counts |
| Is the scale the same? | Stretching one axis makes anything fit |

> [!warning] Careful
> The strongest pictures are drawn afterwards. "Bitcoin follows the path of 1929 / of gold / of the last cycle" is repeated as long as it fits, and nobody posts the chart on the day it stops.

## Step 8: Do it yourself

> [!example] Exercise: Predict with nearest neighbours
> Write `predict(series, length, k)`. Take the last `length` values of `series`. Find the `k` stretches of the same length in the past that are closest to it (smallest sum of squared differences of the plain values; every stretch must be followed by at least one known value). Return the average of the values that came **right after** them.
>
> Start from:
> ```python
> import numpy as np
>
> def predict(series, length, k):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def predict(series, length, k):
>     x = np.asarray(series, dtype=float)
>     now = x[-length:]
>     starts = np.arange(len(x) - length)                      # the stretch x[s : s + length] is followed by x[s + length]
>     d = np.array([((x[s:s + length] - now) ** 2).sum() for s in starts])
>     best = np.argsort(d, kind="stable")[:k]
>     return float(x[starts[best] + length].mean())
> ```

The curve in the second check and the one in the third look equally wild. The method works perfectly on one and not at all on the other. The difference is not in the picture. It is in whether the present decides the future.

## Step 9: What research says

- **Lorenz** (*Journal of the Atmospheric Sciences*, 1969) gave the method its name, "analogues", and used it to measure how fast small differences grow, not to forecast tomorrow.
- **Farmer and Sidorowich** (*Physical Review Letters*, 1987) showed that nearest neighbours predict chaotic systems a short way ahead, from past values alone.
- **Lo, Mamaysky and Wang** (*Journal of Finance*, 2000) let a computer search for chart patterns such as head and shoulders in 31 years of American shares. After several of the patterns the next returns were spread a little differently from usual. That is extra information which, in their words, "may have some practical value". It is not a proof of profit.

## Step 10: Work it by hand

1. A stretch goes 10, 11, 10.5, 12. Another one 200, 220, 210, 240. What is the distance in shape?
2. The page finds that 14 of 20 similar times rose. The method was right in 47 % of 202 past tries. What do you do with the 14?
3. For 100 tries, how many percent right can luck reach (in 95 of 100 rounds)? For 1,000 tries?
4. The twenty lines end between −3.1 % and +2.4 %. You have bought with a target of +4 % in the same time. What does the page tell you?

> [!info] Solutions
> 1. **Zero.** The second is the first one times 20, so all percentages are the same.
> 2. **Nothing.** With this method "14 of 20" has meant nothing in the past.
> 3. 50 + 82/√100 = **58 %**. 50 + 82/√1,000 = **52.6 %**.
> 4. That none of the twenty similar times came near your target. Give it more time, or a nearer target.

## Step 11: In short

- Similar pictures are easy to find, also in prices that were shuffled like cards.
- In 14,628 honest tries on twelve coins the direction was right as often as a coin.
- The range of the twenty is honest: about nine out of ten ended inside. Use it for stops and targets.
- Whoever shows you one twin should show you the others too, and how often the method was right.

## Check yourself

**1. You see today's chart laid over an old one, almost identical. What does this prove?**

- A. That the same will follow
- B. That the archive is large: shuffled prices have equally good twins
- C. That the same traders are active

> [!success]- Answer
> **B. That the archive is large: shuffled prices have equally good twins** For 48 candles the best twin was 0.182 away in real prices and 0.186 in shuffled ones.

**2. How does the page test its own method?**

- A. It compares it with other pages
- B. It repeats the search at about 200 past moments, using only what was known then
- C. It checks whether the twenty twins agree

> [!success]- Answer
> **B. It repeats the search at about 200 past moments, using only what was known then** Everything else would be looking at the end of the story.

**3. The direction was right in 49.8 % of 7,272 tries. What does that mean?**

- A. The twins say nothing about the direction
- B. You should do the opposite
- C. The search needs more twins

> [!success]- Answer
> **A. The twins say nothing about the direction** Doing the opposite would have been right in 50.2 %.

**4. What can you use the twenty lines for?**

- A. To see which way the price goes
- B. To see how far it usually goes in that time
- C. For nothing at all

> [!success]- Answer
> **B. To see how far it usually goes in that time** The range contained the real end in 91 to 92 % of the tries.

**5. Why can nearest neighbours predict a pendulum but not a share?**

- A. Because a pendulum is slower
- B. Because the pendulum's future is decided by its present state, a share's by news that is not there yet
- C. Because shares have more data

> [!success]- Answer
> **B. Because the pendulum's future is decided by its present state, a share's by news that is not there yet** And whoever finds a true twin in a share trades it away.

---

Up: [[Academy Index]] · Previous: [[AC E1.5 Who moves first|Who moves first?]] · Next: [[AC E1.7 Two markets that belong together|Two markets that belong together]]
