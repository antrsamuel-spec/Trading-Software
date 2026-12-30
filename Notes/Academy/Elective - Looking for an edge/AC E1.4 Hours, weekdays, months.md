---
tags: [academy, lesson]
lesson: edge-seasons
path: optional
minutes: 45
source: frontend/src/academy/lessons/e4-4-seasons.lesson
---

# E1.4 Hours, weekdays, months

> **In plain words:** The clock decides how far prices move, and hardly ever where to. What repeats and what does not, a published hour tested on three new years, the story of the bad Thursday, and what the rhythm is really good for.

Up: [[Academy Index]] · Previous: [[AC E1.3 Testing 129 ideas at once|Testing 129 ideas at once]] · Next: [[AC E1.5 Who moves first|Who moves first?]]

| | |
|---|---|
| Path | Looking for an edge · optional · essential for this app |
| Kind | A tool of this app |
| Time | about 45 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson E1.4 · about the Terminal and Research window tabs |
| Demonstrations | 0 on the chart, 5 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC E1.2 How much of it is luck|How much of it is luck?]]

> [!abstract]- Words used here
> - **Funding**: A regular payment between buyers and sellers of a perpetual future.
> - **Perpetual**: A futures contract that never ends.
> - **Stop-loss**: An order that closes a losing trade at a set price.
> - **Usual move**: One standard deviation. In a bell curve, two of three days stay inside it.

## What you will learn

1. Two questions that sound like one
2. Why size has a rhythm
3. Why direction has none
4. Does it repeat?
5. What luck looks like in a table
6. A published hour, on new data
7. The bad Thursday
8. Months are worse
9. What the rhythm is good for
10. Do it yourself
11. What research says
12. Work it by hand
13. In short
14. Check yourself (6 questions)

## Step 1: Two questions that sound like one

"Does Bitcoin behave differently at 14:00?" Yes, very much so. "Does Bitcoin **rise** at 14:00?" That is another question, and the answer is almost always no.

Both are asked with the same table, hour by weekday, and most people look at the colours, green and red. The interesting page is the other one, the size of the moves. This lesson shows why, with numbers you can check yourself.

> [!example] In the app: SEAS
> The *Show me* button opens the Terminal tab, runs `SEAS` and outlines the part described here.
>
> **The hours of the week.** Every cell is the average change within that hour. Green and red everywhere, and it looks as if it meant something. A frame marks the cells that lie further out than luck usually takes a single one.

## Step 2: Why size has a rhythm

A clock cannot move a price. People can, and they keep hours:

| When (world time, UTC) | What happens |
|---|---|
| 13:30 or 14:30 | The New York stock exchange opens, 9:30 local time. The hour before it, at 8:30, most American economic figures come out |
| 15:00 or 16:00 | Reference prices for currencies are fixed in London; funds trade around it |
| 20:00 or 21:00 | New York closes |
| 00:00, 08:00, 16:00 | Funding is paid on most perpetual contracts |
| 00:00 | A new daily candle begins for coins, and Asia starts its day |
| Saturday and Sunday | Exchanges and most trading firms are closed; coins trade on, with fewer people |

("Or" because America and Europe change their clocks and world time does not.)

More people means more orders, more news, more volume, and larger moves. None of these reasons goes away when somebody finds out. That is the important part: **a rhythm with a reason that nobody can trade away stays.**

## Step 3: Why direction has none

Now imagine Bitcoin really rose every day between 21:00 and 22:00. Somebody notices. They buy at 20:59 and sell at 22:00. The next one buys at 20:50 to be first. After a while the rise happens at 20:00, then not at all. A known direction eats itself up. What is left is at most as large as the costs, because below that nobody bothers.

So you should expect: **the size repeats, the direction does not.** Let us see.

## Step 4: Does it repeat?

The page does the simplest honest test. It cuts the time in two halves, builds the table of 168 hours for each, and measures how alike the two are (correlation): 1 is the same pattern, 0 nothing in common. One year to 24 December 2026:

| Market | Size of the move | Direction |
|---|---|---|
| Bitcoin | **0.66** | −0.15 |
| Ether | **0.62** | −0.14 |
| Solana | **0.55** | −0.26 |
| Gold | **0.85** | −0.12 |
| Nvidia | **0.78** | −0.16 |
| Tesla | **0.89** | −0.24 |

Pure luck stays below 0.15. All sixteen markets we looked at say the same: size between 0.37 and 0.89, direction between −0.26 and +0.03.

![[fig-season-halves.svg]]
*Figure: The 24 hours of the day for Bitcoin, one point per hour: left the size of the move, right the direction. Across the first half of the three years, upwards the second half. A pattern that repeats lies on the diagonal.*

With **three years** the picture of the size gets even clearer (Bitcoin 0.84, Ether 0.81). The direction rises a little: Bitcoin 0.08, Ether 0.16, Solana 0.15, and one real outlier, XRP with 0.29. So there *is* a trace of direction in the hours. We will follow it in a moment.

> [!example] In the app: SEAS
> The *Show me* button opens the Terminal tab, runs `SEAS` and outlines the part described here.
>
> **The two likenesses.** The first line of the page is the most important one: how many hours stand out, how many luck would give, and whether the pattern of the first half came back in the second.

## Step 5: What luck looks like in a table

168 cells. Even if nothing is there, one in twenty lies further out than 1.96 standard errors: about **8**, and up to 13 now and then. Bitcoin's year shows 6.

And how far does a single cell wander by luck? In one year every hour of the week happens 52 times. Bitcoin's hourly changes spread by 0.5 %. So

$$ \text{error} = \frac{0.5}{\sqrt{52}} = 0.07\,\%, \qquad \text{luck reaches about } \pm 0.14\,\% $$

An honest table of one year therefore shows averages of ±0.1 % in many cells, without any meaning. And ±0.1 % is just what buying and selling costs.

## Step 6: A published hour, on new data

In 2022 two researchers of Quantpedia, Padyšák and Vojtko, looked at hourly Bitcoin prices from October 2015 to February 2022. The two hours from **21:00 to 23:00 UTC**, when the big stock exchanges are closed, were the best of the day.

This is a gift, because it gives us a real test: the rule is fixed and in print, and our three years (from 25 December 2023) are **all new**. We changed nothing: buy at 21:00, sell at 23:00, every day, 1,096 times.

| | Average | Any two hours | $z$ | After costs |
|---|---|---|---|---|
| Bitcoin | **+0.054 %** | +0.004 % | 2.3 | **−0.05 %** |
| Ether | +0.084 % | +0.002 % | 2.2 | −0.02 % |
| Dogecoin | +0.094 % | +0.005 % | 2.2 | −0.02 % |
| Solana | +0.074 % | +0.003 % | 1.7 | −0.04 % |
| XRP | 0.000 % | +0.009 % | −0.2 | −0.11 % |
| Twelve coins together | +0.068 % | +0.004 % | 2.2 | −0.05 % |

It came back! Of all 24 places in the day, this was the best one again. That is once in 24, and a real confirmation, because nobody searched for it here.

And still nobody gets rich on it. It earns **half of what it costs**. That is exactly where one would expect a known effect to end up: as large as what stops people from collecting it. By year for Bitcoin: +0.113 % in the first, +0.073 % in the second, **−0.026 %** in the last. That may be bad luck or the end of it; one year cannot tell.

What is it good for, then? If you want to buy anyway, buying at 21:00 instead of 23:00 was a little better on average: 5 dollars on 10,000. Take it if it costs nothing, and never build a strategy on it.

> [!example] In the app: Research window tab
> The *Show me* button opens the Research window tab and outlines the part described here.
>
> **Repeat it.** Start from the idea **The candle of 20:00** (the decision falls at its close, so the purchase at 21:00), holding time 2 candles of one hour, three years. In the terminal, a click on any hour of `SEAS` prepares the same test.

## Step 7: The bad Thursday

Here is one that nobody had printed. We found it while writing this lesson, so watch what happens.

In the year to December 2026 Bitcoin lost **0.90 %** on the average Thursday. Not only Bitcoin: Ether −1.12 %, Solana −0.82 %, XRP −0.94 %, Avalanche −1.19 %. **All twelve** coins we follow, between −0.61 and −1.19 %. Every other weekday was mixed. Test it properly, all twelve together, from midnight to midnight UTC:

> 612 cases on 51 Thursdays: −0.95 % against −0.15 % on any day. $z = -2.05$, chance does it 3 times in 100. Selling short would have left **+0.83 % per case after costs**.

Twelve out of twelve, a clear number, a nice profit. Would you trade it? Three questions first:

1. **How many bets is it really?** Not 612 but 51, because all coins fall together.
2. **How many were tried?** There are seven weekdays. That at least one of them looks this extreme happens in $1 - 0.97^7 = 19\,\%$ of all years.
3. **Did it exist before?** The two years before: Thursday 0.28 % below any day, $z = -0.88$. In 2024 exactly nothing ($z = 0.01$).

Case closed. There is no reason why Thursdays should be bad, one weekday always comes last, and the coins agree with each other because they always do. If you had seen only the first paragraph, on social media, with a red bar chart, you would have believed it.

## Step 8: Months are worse

Hours give you thousands of cases. How many Octobers has Bitcoin had on Binance's futures market? **Eight.** Six of them rose, on average by 14 %; hence "Uptober". June rose in two of seven years, with an average of −9 %.

How often does a pure coin do this? For a single month, one or fewer or six or more rises in seven years has a chance of 16 in 128, one in eight. But there are twelve months, and you pick the most striking one afterwards:

$$ 1 - \left(1 - \tfrac{16}{128}\right)^{12} = 80\,\% $$

In four of five made-up markets at least one month looks like Bitcoin's July (6 of 7). Even a month that rose in **every** one of seven years, like XRP's July, or in none of them turns up in 17 % of made-up markets.

"But June was bad for all of them!" Bitcoin 2 of 7, Ether 1 of 7, Solana 1 of 6, XRP 1 of 7, BNB 0 of 7, Dogecoin 0 of 6. Yes, and it is the same seven Junes. Coins move together, so this is one story told six times.

> [!example] In the app: SEAS MONTHS
> The *Show me* button opens the Terminal tab, runs `SEAS MONTHS` and outlines the part described here.
>
> **Every month since the start.** Read the rows, not only the averages: one month of +200 % makes a whole column green. The line **Rose** counts how many times it went up.

> [!question] Practice: A month that never fails
> In the app this gives a new task with new numbers each time.

## Step 9: What the rhythm is good for

The size of the moves repeats, so you can use it every day. Bitcoin in the last three years, average move within the hour: **0.55 %** at 14:00, 0.50 % at 15:00, 0.43 % at 13:00, but **0.25 %** at 04:00 and 10:00.

**1. Stops and position size.** A stop of 0.5 % is two normal hours away at 04:00 and less than one at 14:00. If you always risk 100 dollars and set the stop at twice the usual hourly move:

| | Usual move | Stop | Position for 100 dollars of risk |
|---|---|---|---|
| 04:00 | 0.25 % | 0.50 % | 20,000 dollars |
| 14:00 | 0.55 % | 1.10 % | 9,100 dollars |

**2. "Three times the usual volume."** Compared with the last 20 hours, *every* 14:00 has a lot of volume. Compare with the same hour of other days, and only the special ones are left. In the lab this is **Compared with: the same time of day**.

**3. Breakouts.** A new high at 04:00 on a Sunday was made by a few people. A new high at 15:00 on a Tuesday had to get past everybody.

**4. Shares, gold and currencies.** While their home exchange is closed they hardly move: Tesla 0.15 % at 04:00, 0.73 % at 14:00. Orders there find few partners. The page `NITE` and the lesson *Nights, weekends and the opening* are about exactly this.

**5. When to leave.** If you do not want to sit through 13:00 to 16:00 UTC with an open position, that is a decision about risk, and it needs no forecast.

> [!example] In the app: SEAS SIZE
> The *Show me* button opens the Terminal tab, runs `SEAS SIZE` and outlines the part described here.
>
> **The page worth using.** Size instead of direction. The dark band around the opening of New York is there in every market and every year.

## Step 10: Do it yourself

> [!example] Exercise: Does the pattern repeat?
> Write `repeats(hour, change)`. `hour[i]` is the hour of the day (0 to 23) and `change[i]` the change in percent of candle `i`, in the order of time. Cut the candles in the middle. For each half calculate per hour the average change and the average **size** (absolute change). Return two numbers: the correlation of the 24 averages of the first half with those of the second, first for the direction, then for the size.
>
> Start from:
> ```python
> import numpy as np
>
> def repeats(hour, change):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def repeats(hour, change):
>     hour, change = np.asarray(hour), np.asarray(change, dtype=float)
>     middle = len(change) // 2
>     def table(values):
>         return [np.array([part[h == k].mean() for k in range(24)])
>                 for part, h in ((values[:middle], hour[:middle]), (values[middle:], hour[middle:]))]
>     link = lambda values: float(np.corrcoef(*table(values))[0, 1])
>     return link(change), link(np.abs(change))
> ```

## Step 11: What research says

- **French** (*Journal of Financial Economics*, 1980) found that American shares fell on Mondays on average, in every five-year stretch from 1953 to 1977. Later studies no longer find it after 1987. The most famous weekday of all disappeared after it was printed.
- **Bouman and Jacobsen** (*American Economic Review*, 2002): in 36 of 37 countries shares did better from November to April than from May to October, "sell in May". Others objected that in America two bad months, October 1987 and August 1998, explain most of it.
- **Sullivan, Timmermann and White** (*Journal of Econometrics*, 2001) wrote down nearly 9,500 calendar rules one could think of and used a hundred years of data. Alone, the best ones look extremely significant. Measured against all the rules they were picked from, none remains.

## Step 12: Work it by hand

1. A page shows 24 hours × 7 days for a coin, and 11 cells stand out. How many would you expect by luck?
2. One hour of the week has risen by 0.12 % on average in one year (52 times). The hourly changes spread by 0.8 %. How many standard errors is that?
3. You set your stop at twice the usual hourly move and risk 50 dollars. How large is the position when the usual move is 0.4 %?
4. In a market with six complete years, how likely is it that at least one of the twelve months rose in all six or in none?

> [!info] Solutions
> 1. 168 × 0.05 = **8.4**, with up to 13 now and then. 11 says nothing.
> 2. Error = 0.8 / √52 = 0.111 %. So 0.12 / 0.111 = **1.1**. Nothing.
> 3. Stop 0.8 %. 50 / 0.008 = **6,250 dollars**.
> 4. For one month 2/64 = 1/32. For twelve: 1 − (31/32)¹² = **32 %**. One in three.

## Step 13: In short

- The clock decides how far prices go, because people keep hours. That repeats in every market.
- It says almost nothing about the direction. What is known disappears, or shrinks to the size of the costs.
- A published hour came back on three new years, at half of its costs, and was gone in the last one.
- One weekday always comes last, and one month always looks lucky. Ask how many there were to choose from.
- Use the rhythm for stops, position size and for comparing volume.

## Check yourself

**1. In the table of hours the size repeats with 0.84 and the direction with 0.08. What does that mean?**

- A. How far Bitcoin moves at an hour can be expected again, where it goes cannot
- B. Bitcoin rises in 84 % of the hours
- C. The table has 8 % errors

> [!success]- Answer
> **A. How far Bitcoin moves at an hour can be expected again, where it goes cannot** The likeness compares the pattern of the first half with that of the second.

**2. All twelve coins fell on the average Thursday of last year. Why is that not twelve proofs?**

- A. Because Thursday is not a real trading day
- B. Because the coins move together, so it is one story told twelve times
- C. Because twelve is too small a number for coins

> [!success]- Answer
> **B. Because the coins move together, so it is one story told twelve times** There were 51 Thursdays, not 612.

**3. Why does a known rise at a certain hour tend to disappear?**

- A. Exchanges change their rules
- B. People buy before it, until nothing is left that pays the costs
- C. Prices have no memory

> [!success]- Answer
> **B. People buy before it, until nothing is left that pays the costs** What can be traded is traded away. A rhythm in size has nothing to trade directly.

**4. The published stretch from 21:00 to 23:00 earned +0.054 % on new data and costs about 0.10 %. What is a sensible use?**

- A. Trade it every day with leverage
- B. If you want to buy anyway, prefer to do it before those hours
- C. None, because the effect was not real

> [!success]- Answer
> **B. If you want to buy anyway, prefer to do it before those hours** It was confirmed on new data, but it is smaller than its costs.

**5. A month rose in 6 of 7 years. How special is that among twelve months?**

- A. Very special, about 6 in 100
- B. Not at all: with twelve months to choose from, luck does this in more than half of all markets
- C. It is proof if the average is above 10 %

> [!success]- Answer
> **B. Not at all: with twelve months to choose from, luck does this in more than half of all markets** For one fixed month 6 or more of 7 has a chance of 8 in 128. Among twelve, at least one does it 54 times in 100.

**6. You use the same stop of 0.5 % at 04:00 and at 14:00. What happens?**

- A. Nothing special, the risk is the same
- B. At 14:00 ordinary movement hits it far more often
- C. At 04:00 it is hit more often, because nobody trades

> [!success]- Answer
> **B. At 14:00 ordinary movement hits it far more often** 0.5 % is two usual hours at 04:00 and less than one at 14:00.

---

Up: [[Academy Index]] · Previous: [[AC E1.3 Testing 129 ideas at once|Testing 129 ideas at once]] · Next: [[AC E1.5 Who moves first|Who moves first?]]
