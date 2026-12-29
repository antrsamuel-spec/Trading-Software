---
tags: [academy, lesson]
lesson: edge-scan
path: optional
minutes: 45
source: frontend/src/academy/lessons/e4-3-scan.lesson
---

# E1.3 Testing 129 ideas at once

> **In plain words:** One idea always comes out on top, also when all are worthless. How the scan finds out whether yours is better than the best of pure luck, what our own runs showed, and how much of a winner usually comes back.

Up: [[Academy Index]] · Previous: [[AC E1.2 How much of it is luck|How much of it is luck?]] · Next: [[AC E1.4 Hours, weekdays, months|Hours, weekdays, months]]

| | |
|---|---|
| Path | Looking for an edge · optional · essential for this app |
| Kind | A tool of this app |
| Time | about 45 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson E1.3 · about the Research window and Robustness window tabs |
| Demonstrations | 0 on the chart, 2 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC E1.2 How much of it is luck|How much of it is luck?]]

> [!abstract]- Words used here
> - **Squeeze**: A very quiet stretch, or traders forced to buy back (the lesson says which).
> - **Funding**: A regular payment between buyers and sellers of a perpetual future.
> - **Open interest**: How many contracts are open right now.
> - **Sharpe**: Average daily return divided by how much it jumps around, scaled to a year.

## What you will learn

1. The best of a hundred coin throwers
2. What is in the library
3. A thousand worlds without any edge
4. Our own runs, all of them
5. How to read the page
6. How much of the list is luck?
7. Do the winners come back?
8. From the list to a trade
9. Do it yourself
10. What research says
11. Work it by hand
12. In short
13. Check yourself (6 questions)

## Step 1: The best of a hundred coin throwers

Let a thousand people throw a coin ten times. On average one of them gets ten heads. Give them an interview and they will explain their technique.

Trading ideas work the same way. Test a hundred useless ones, and the best of them will look excellent: with $|z|$ around **2.7**, a result that chance produces "once in 144" for a single idea. Nothing is wrong with the calculation. It answers the wrong question. You did not ask one idea, you asked a hundred and kept the loudest.

![[fig-scan-best.svg]]
*Figure: How strong the best idea looks when none of them works. The dot is the middle case, the line covers 90 of 100 runs. Worked out for ideas that have nothing to do with each other.*

So there are two questions, and people mix them up all the time:

| Question | Who asks it | What it needs |
|---|---|---|
| Does **this** idea do better than chance? | You had one idea before you saw any data | $\lvert z \rvert$ of 1.96 |
| Is the **best of my list** better than the best of a list of nonsense? | You searched | About 3.5 for a hundred ideas |

**Research → Many ideas** exists for the second one. It takes a library of 129 known ideas, tests them all on your markets in one go, and compares the winner with the winners of pure luck.

## Step 2: What is in the library

Known ideas from books and forums. None is in there because it works; a few are in there because they cannot.

| Group | Ideas | Examples |
|---|---|---|
| Trend | 18 | Closes above the 200-candle average, golden cross, MACD crosses its signal line |
| Pace | 16 | RSI falls below 30, comes back above 30, two-candle RSI below 5 |
| Breakouts | 12 | New high of 20, 55 or 200 candles, failed breakouts |
| Swings | 10 | Outside the Bollinger bands, end of a squeeze, giant candles |
| Volume | 8 | Three times the usual volume, crosses the average price of the day |
| Candles | 14 | Engulfing, hammer, shooting star, doji, four closes in a row |
| Clock | 33 | Every hour of the day, every weekday, the hours around funding |
| Home exchange | 8 | The exchange opens, opens 1 % higher, closed after a session of −2 % |
| Positioning | 10 | Funding above 30 % a year, open interest collapses while the price falls |

The last two groups appear only where they make sense: home exchanges for shares, metals and currencies, positioning for Bitcoin and Ether.

> [!example] In the app: Research window tab
> The *Show me* button opens the Research window tab and outlines the part described here.
>
> **The groups.** Leave them all on for the first run. Switching off a group *after* you saw it do badly is searching too, just hidden.

## Step 3: A thousand worlds without any edge

How do you find out what the best of 119 useless ideas looks like? By making them useless, on purpose, and looking.

The scan takes the cases of **all** ideas and slides them along the price history together, by the same distance. You know this step from the last lesson. In such a shifted world every idea still fires as often as before, in the same bunches, and "RSI above 70" still fires together with "new high of 20 candles", because they are relatives. Only one thing is broken: the link to what the price did next. Up to 2,000 distances give up to 2,000 worlds in which nothing can work.

From each world the scan notes the $|z|$ of its **best** idea. Sort these 2,000 numbers and take the one that only 1 in 20 worlds beats:

$$ \text{needed } |z| = \text{95th of 100 in the list of } \max_i |z_i^{(\text{world})}| $$

That is the bar. It is known as **White's reality check** (2000). Compared with simply dividing by the number of ideas (Bonferroni), it can go either way:

- **lower**, because ten ideas that all say "the price is high" are not ten ideas, and searching among relatives is less searching;
- **higher**, because real prices have giant days, and one giant day in the right place makes a big $z$.

For 119 ideas on twelve shares, held for 4 hours, the reality check asked for **3.66** and Bonferroni for 3.53. For 111 ideas on twelve coins, held for 6 hours, it was **3.39** against 3.51.

## Step 4: Our own runs, all of them

Here is everything we got, not the best of it. Hourly candles; twelve busy shares from January to 24 December 2026, twelve busy coins from December 2025 to 24 December 2026.

| Run | Ideas | "Good" on their own (5 %) | Luck alone gives | Stand out |
|---|---|---|---|---|
| Shares, held 4 hours | 119 | 9 | 6 on average, up to 12 | **0** |
| Shares, held 12 hours | 119 | 4 | 6, up to 14 | **0** |
| Shares, held 24 hours | 119 | 4 | 6, up to 17 | **0** |
| Coins, held 6 hours | 111 | 6 | 5.5, up to 12 | **0** |
| Coins, held 12 hours | 111 | 3 | 5.5, up to 13 | **0** |
| Coins, held 24 hours | 111 | 6 | 5.5, up to 15 | **0** |

("Up to" means: only 1 lucky world in 20 has more. It grows with the holding time, because then all ideas sit in the same few large moves.)

Six runs, 690 tests, 32 "discoveries" where luck gives about 35, and not one that beats the best of pure luck. The strongest of all: **"While closed: 2 % above the last close"** for shares, held 12 hours. +0.51 % better than any moment, $z$ = 3.18. Tested alone, that is once in 700. In the list, 3.48 would have been needed. And the unseen part? +0.13 %, which after costs is **−0.11 %**.

This is not a disappointment, it is the normal state of a busy market. These ideas are printed in every book, thousands of programs watch them, and what was in them has been traded away. It is worth a lot to see it with your own eyes **once**, before you put money on a hammer candle.

## Step 5: How to read the page

Four things, in this order.

**1. The verdict.** Does anything stand out from luck? If not, you may still look around, but as a reader, not as a buyer.

**2. The picture.** All ideas from the strongest to the weakest. The grey band is what the strongest, second strongest, third strongest idea of the lucky worlds look like. If your line runs inside the band from left to right, the *whole list* looks like luck. An edge would look like this: the first few points well above the band, the rest inside.

**3. The unseen part, as a crowd.** How many of all ideas kept their direction? Without any edge it is about half. This is a strong test, because it needs no single winner. In our runs it was 55 of 119, 59 of 119, 71 of 119, 44 of 111, 55 of 111 and 55 of 111: together 339 of 690, or **49 %**.

(Do not test this with the coin formula. Ideas are relatives, so whole families keep or lose their direction together, and the number swings more than coins would.)

**4. The table.** Click a row and the idea opens in **One condition**, with everything from the first lesson of this track.

> [!example] In the app: Research window tab
> The *Show me* button opens the Research window tab and outlines the part described here.
>
> **One holding time, not three.** Two more holding times triple the number of tests, and the bar rises with it.

## Step 6: How much of the list is luck?

The column **Luck in such a list** answers a softer question. Not "is the winner real?", but: *if I take all ideas down to this row, what share of them will be luck?* It is the method of Benjamini and Hochberg (1995). Sort the chances $p$ from the smallest. For the one in place $i$ of $K$:

$$ q_i = \frac{p_i \times K}{i} $$

(and no $q$ may be larger than one further down). By hand, with ten ideas:

| Place | 1 | 2 | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|---|
| Chance $p$ | 0.002 | 0.004 | 0.030 | 0.048 | 0.20 | 0.31 |
| $p \times 10 / \text{place}$ | 0.020 | 0.020 | **0.100** | 0.120 | 0.40 | 0.52 |

Take the first three, and about one in ten of such picks is luck. Take four, and it is 12 in 100. Taken alone, all four "pass" 5 %. After Bonferroni (0.05 / 10 = 0.005) only two are left.

When do you want which? If a mistake is expensive, because you will trade **one** idea, use the needed $z$. If you want a short list for further tests on fresh data, the share of luck is the better guide: a few duds in the list cost only time.

> [!question] Practice: How much of the list is luck?
> In the app this gives a new task with new numbers each time.

## Step 7: Do the winners come back?

The most honest test is time. We ran the 111 ideas on the twelve coins in three separate years, always held for 12 hours, and asked what became of the ten best.

| | In their year | One year later | Two years later |
|---|---|---|---|
| Ten best of 2023/24 | +0.36 % | +0.11 % | +0.10 % |
| Ten best of 2024/25 | +0.27 % | +0.05 % | |

(Better than any moment, before costs of about 0.12 %.)

Two lessons in one table. First: **about a quarter comes back**, sometimes less. Second: it is not nothing. After 2023/24 all ten kept their direction in the next year, and six in the year after that. There is something real in there, but it is smaller than the costs.

This shrinking has a name, the **winner's curse**: the top of a list is where good ideas and good luck meet, and only the ideas stay. You can put a number on it. Compare the $z$ of all ideas in one year with their $z$ in the next. If the link (correlation) is $\rho$, then a good first guess for next year is

$$ \text{expected effect} = \rho \times \text{measured effect} $$

In our three years $\rho$ was 0.27, 0.09 and, from the first to the third, 0.23. So an idea that shows +0.40 % today should be planned with about **+0.10 %**. If that does not pay the costs, it is not a trade.

## Step 8: From the list to a trade

1. **Decide on markets and holding time first**, and write down why.
2. Run the scan **once**. Look at the verdict, the band, the half.
3. From the top of the list take only ideas for which you can say **who is paying you, and why they keep doing it**. A forced seller, a fund that must rebalance, a crowd that chases. "The hammer has a long tail" is not a reason.
4. Look closely (click the row). Same direction in most periods? A hill of holding times, not a single peak?
5. Test it on markets that were **not** in the scan, with exactly the same rule. This is your real exam; the last lesson of this track does one from start to end.
6. Cut the effect to a quarter. Do costs still fit in twice?

> [!warning] Careful
> The scan writes every idea into the research log. After a run with 111 ideas your next own idea needs a $z$ of about 3.5. That is not a punishment. You *have* looked at 111 ideas, and the 112th will be influenced by what you saw.

## Step 9: Do it yourself

> [!example] Exercise: The bar and the share of luck
> Write two functions. `needed_z(worlds)` gets a table (numpy array) with one row per idea and one column per lucky world, filled with `z` values, and returns the bar: the value that the best $|z|$ of a world beats in only 5 of 100 worlds (use `np.percentile(..., 95)`). `luck_share(p)` gets a list of chances in any order and returns the $q$ of each one, in the same order.
>
> Start from:
> ```python
> import numpy as np
>
> def needed_z(worlds):
>     raise NotImplementedError("Replace this line with your code")
>
> def luck_share(p):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def needed_z(worlds):
>     return np.percentile(np.abs(worlds).max(axis=0), 95)
>
> def luck_share(p):
>     p = np.asarray(p, dtype=float)
>     k = len(p)
>     order = np.argsort(p)
>     raw = p[order] * k / np.arange(1, k + 1)
>     q = np.empty(k)
>     q[order] = np.minimum(np.minimum.accumulate(raw[::-1])[::-1], 1)
>     return q
> ```

## Step 10: What research says

- **Sullivan, Timmermann and White** (*Journal of Finance*, 1999) put 7,846 trading rules on a hundred years of the Dow Jones index and used the reality check. The best rule was better than luck in the old data. In the ten years after the original study it earned nothing extra any more.
- **Harvey, Liu and Zhu** (*Review of Financial Studies*, 2016): with everything that has been tried on share returns, a new finding should show a t-value above 3.0.
- **Bailey and López de Prado** (*Journal of Portfolio Management*, 2014) turned the same thought into a formula for backtests, the *deflated Sharpe ratio*. The Robustness window calculates it from your research log.

## Step 11: Work it by hand

1. You test 40 useless ideas that have nothing to do with each other. How many pass the 5 % limit on average? How likely is it that at least one does?
2. The sorted chances of 50 ideas begin with 0.001, 0.003, 0.012. What are the first three $q$? Which ideas would you keep if one in ten may be luck?
3. An idea shows +0.60 % per trade, costs are 0.12 %. The link from year to year is 0.25. What do you plan with, and what is left?
4. A friend shows you a strategy with $z$ = 3.0 and says it was "one of the ones I tried last weekend". What do you ask?

> [!info] Solutions
> 1. 40 × 0.05 = **2**. At least one: 1 − 0.95⁴⁰ = **87 %**.
> 2. 0.001 × 50 / 1 = 0.05; 0.003 × 50 / 2 = 0.075; 0.012 × 50 / 3 = 0.20. Keep the **first two**.
> 3. 0.60 × 0.25 = **0.15 %**. After costs **0.03 %** are left, too little for any surprise.
> 4. **How many** did you try? With 20 the bar is 3.02, with 100 it is 3.48. And whether the rule was looked at on any data that was not part of the weekend.

## Step 12: In short

- One idea is always the best. Ask whether it is better than the best of nonsense.
- The scan makes up to 2,000 worlds without an edge from your own data and compares.
- In six runs with 690 tests nothing stood out, and 49 % kept their direction.
- About a quarter of a winner's advantage came back in the next year.
- The scan is good for two things: a cold shower, and a short list for tests on fresh markets.

## Check yourself

**1. You test 100 useless ideas. How strong will the best one look, roughly?**

- A. z near 0, because they are useless
- B. z around 2.7
- C. z above 5

> [!success]- Answer
> **B. z around 2.7** The best of a hundred is far out by definition. That is why the bar for a hundred ideas is about 3.5.

**2. Why does the scan slide all ideas by the same distance?**

- A. So that relatives such as "RSI above 70" and "new high" stay relatives
- B. Because it is faster
- C. So that every idea has the same number of cases

> [!success]- Answer
> **A. So that relatives such as "RSI above 70" and "new high" stay relatives** A hundred copies of one idea are one idea. The bar must know that.

**3. 9 of 119 ideas pass the 5 % limit. What does that say?**

- A. Nine ideas work
- B. Nothing yet: luck alone gives about 6, and up to 12 now and then
- C. The other 110 are proven useless

> [!success]- Answer
> **B. Nothing yet: luck alone gives about 6, and up to 12 now and then** Compare the number with what luck gives, not with zero.

**4. What does "Luck in such a list: 20 %" in a row mean?**

- A. The idea has a 20 % chance of losing
- B. If you take all ideas down to this row, about one in five of them is expected to be luck
- C. The idea wins in 80 % of the cases

> [!success]- Answer
> **B. If you take all ideas down to this row, about one in five of them is expected to be luck** It is a statement about the list, not about the single trade.

**5. The best idea of last year showed +0.40 %. What is a sensible plan for next year?**

- A. +0.40 %
- B. About a quarter of it, and check whether that still pays the costs
- C. Zero, it can never work again

> [!success]- Answer
> **B. About a quarter of it, and check whether that still pays the costs** That is about what came back in our three years with twelve coins.

**6. What is the best next step for a promising idea from the scan?**

- A. Try other settings until the unseen part looks good as well
- B. Test exactly the same rule on markets that were not in the scan
- C. Trade it at once with a small amount

> [!success]- Answer
> **B. Test exactly the same rule on markets that were not in the scan** Changing the settings makes the unseen part a part of the search.

---

Up: [[Academy Index]] · Previous: [[AC E1.2 How much of it is luck|How much of it is luck?]] · Next: [[AC E1.4 Hours, weekdays, months|Hours, weekdays, months]]
