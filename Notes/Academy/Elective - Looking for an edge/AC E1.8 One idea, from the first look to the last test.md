---
tags: [academy, lesson]
lesson: edge-journey
path: optional
minutes: 50
source: frontend/src/academy/lessons/e4-8-journey.lesson
---

# E1.8 One idea, from the first look to the last test

> **In plain words:** We take one real idea all the way. The rules for passing were written down before the last data was loaded. One test failed, one passed. What you do then is the actual craft.

Up: [[Academy Index]] · Previous: [[AC E1.7 Two markets that belong together|Two markets that belong together]] · Next: [[AC E1.9 Another market as a condition|Another market as a condition]]

| | |
|---|---|
| Path | Looking for an edge · optional · essential for this app |
| Kind | A tool of this app |
| Time | about 50 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson E1.8 · about the Research window, Builder window and Backtest window tabs |
| Demonstrations | 0 on the chart, 1 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC E1.1 What followed every time|What followed every time?]], [[AC E1.2 How much of it is luck|How much of it is luck?]] and [[AC E1.3 Testing 129 ideas at once|Testing 129 ideas at once]]

> [!abstract]- Words used here
> - **Stop-loss**: An order that closes a losing trade at a set price.

## What you will learn

1. Seven stations
2. Station 1: the first look
3. Station 2: is there a reason?
4. Station 3: write it down, then stop touching it
5. Station 4: the years after
6. Station 5: the exam
7. What does a failed test tell you?
8. Station 6: could you trade it?
9. Station 7: the decision
10. Do it yourself
11. Work it by hand
12. In short
13. Check yourself (6 questions)

## Step 1: Seven stations

You know the tools now. This lesson uses them on one idea, in the right order, and shows every number, including the ones that hurt.

| Station | Question | What usually kills the idea here |
|---|---|---|
| 1. First look | Does anything happen at all? | Nothing happens |
| 2. Reason | Why should it, and who pays? | Nobody has to pay you |
| 3. Fixed rule | What exactly will I test, and when do I give up? | You keep changing it |
| 4. Later years | Does it still hold in the time after I found it? | It fades |
| 5. The exam | Does it hold in data I have never touched? | Luck runs out |
| 6. Trade | What is left after costs, and could I live with it? | Fees, or your nerves |
| 7. Decision | Trade, watch or bury? | Pride |

Most ideas die at station 1 or 4. That is a good thing. Every idea that dies on paper costs you nothing.

## Step 2: Station 1: the first look

We run **Many ideas at once** on twelve busy coins, from 25 December 2023 to 25 December 2024, held for 12 hours. 111 ideas. Near the top, in **third place**, stands an old acquaintance:

> **New high of 200 candles.** The price closes above the highest high of the last 200 hours. Buy, and get out 12 hours later.

| Cases | After 12 hours | Any 12 hours | Difference | Chance does this | Left after costs |
|---|---|---|---|---|---|
| 645 | +0.67 % | +0.15 % | **+0.52 %** | 1.2 times in 100 | +0.53 % |

"Once in 80" sounds strong. But you have read the lesson on scans: among 111 useless ideas the best one looks like that anyway. The strength needed to stand out was $z = 3.49$; this idea had 2.51.

So after station 1 we know exactly one thing: **this idea is worth a second look.** Nothing more. And we know that +0.52 % is too good, because we picked it from the top of a list.

## Step 3: Station 2: is there a reason?

An idea without a reason is a pattern in the clouds. Ask three questions:

**Is it known elsewhere?** Yes, and that is unusual. Buying strength is one of the few things found over and over. Moskowitz, Ooi and Pedersen (*Journal of Financial Economics*, 2012) found it in each of 58 futures on shares, currencies, raw materials and bonds: what rose for up to a year tended to go on for a while. Liu and Tsyvinski (*Review of Financial Studies*, 2021) report strong momentum in coins as well.

**Who is on the other side?** People who sell because "it has gone up so much already". People who took a short position and must buy it back when the price breaks out. And news that spreads slowly.

**Why is it still there?** Because it is unpleasant. You buy at the highest price in eight days, and more than half the time you are wrong. We will see that in the numbers.

> [!warning] Careful
> A reason does not prove anything. People find a reason for every pattern *after* they have seen it. It only decides which ideas deserve your time. Note also that the research looks at months, and our rule at 12 hours.

## Step 4: Station 3: write it down, then stop touching it

Before going on we wrote this on a page, with the time on it, **before the data for the exam was loaded**:

> **Rule.** Close above the highest high of the last 200 one-hour candles, and not above it one candle before. Buy at the next opening, out 12 hours later. No stop, no target, never two at once per market.
>
> **Exam A.** Twenty other coins that were never used in any of our studies, the same three years.
>
> **Exam B.** The first twelve coins in the three years *before* December 2023, which we had never loaded.
>
> **Passed** if all three are true: (1) the difference is above zero and chance does it at most 5 times in 100; (2) something is left after costs; (3) the difference is above zero in at least two of the three years.
>
> **Known beforehand:** without its best 5 % of cases the rule loses money.

Why so strict? Because you will meet the result with a wish in your head. If the limit is not on paper, 10 in 100 becomes "almost", and "almost" becomes a trade. The research world calls this **registering a test in advance**.

> [!tip] Tip
> Your own page needs five lines: rule, markets, period, limits, date. The **research log** in the app keeps count of what you tried, but it cannot know what you promised yourself.

## Step 5: Station 4: the years after

First the time after the find, same twelve coins:

| | Cases | Difference | Chance does this | Left after costs |
|---|---|---|---|---|
| 2023/24, where it was found | 645 | +0.52 % | 1.2 in 100 | +0.53 % |
| 2024/25 | 546 | +0.20 % | 37 in 100 | +0.06 % |
| 2025/26 | 435 | +0.29 % | 19 in 100 | +0.08 % |
| The two later years together | 986 | **+0.23 %** | 15 in 100 | **+0.06 %** |

The direction held twice. The size fell to **less than half**. This is not bad luck, this is normal: at the top of a list you find ideas that are good *and* were lucky, and the luck does not come back. McLean and Pontiff (*Journal of Finance*, 2016) saw the same with 97 published share effects: a quarter weaker in new data, and more than half weaker once everybody could read about them.

**Always plan with the later number, never with the first one.**

> [!warning] Careful
> Now you could look at the three years together: 1,633 cases, +0.36 %, chance once in 100. Looks great, and is cheating: the year in which you *found* the idea is still in it.

## Step 6: Station 5: the exam

Loaded once, looked at once.

![[fig-journey-tests.svg]]
*Figure: The difference from any other moment, with the range in which the true value probably lies (95 of 100). Data: Binance, own calculation.*

| | Exam A: twenty fresh coins | Exam B: three earlier years |
|---|---|---|
| Cases | 2,676 | 1,614 |
| Difference | +0.23 % | +0.39 % |
| Chance does this | **10 in 100** | 1.2 in 100 |
| Left after costs | +0.08 % | +0.36 % |
| Year by year | +0.39, −0.09, +0.33 % | +0.62, −0.05, +0.26 % |
| (1) chance at most 5 in 100 | **failed** | passed |
| (2) something left | passed | passed |
| (3) two of three years | passed | passed |
| **Result** | **Failed** | **Passed** |

One failed, one passed. No film ends like this, but research does, all the time.

**What we must not do now:** say that 10 in 100 is "nearly" 5. Leave out the coins that did badly. Take 48 hours instead of 12, because on the fresh coins that left +0.28 %. All of this is a *new* idea, found in the exam data. It would need its own exam.

**The trap in exam A.** The usual formula gives $t = 2.08$ for the very same 2,676 cases, and most tools would print "significant". But the cases lie on only 601 different days, because coins break out together. Counted honestly it is chance 10 times in 100.

## Step 7: What does a failed test tell you?

Less than you think, and the reason is worth understanding.

Suppose the idea is real, and worth the +0.23 % of the two later years. The result of exam A wobbles by about ±0.15 % (one standard error), because 601 days are not many. To pass, it had to come out above $1.96 \times 0.15 = 0.30$ %. How often does something with a true value of 0.23 come out above 0.30? **About one time in three.**

So exam A would have failed a *real* idea two times out of three. "Failed" means "not shown", and not "shown to be nothing".

This cuts both ways. Exam B passed, but look closer: its best year was 2021, when coins rose many times over, and one coin (DOGE, +2.28 % per case) carries a lot of it. The year 2022, when the market fell, brought nothing.

Look at all nine boxes of a year and a group of coins together: seven above zero, two just below. That is what a **small, real, unreliable** effect looks like. It is also what most real effects look like.

> [!question] Practice: How many cases do you need?
> In the app this gives a new task with new numbers each time.

## Step 8: Station 6: could you trade it?

Forget the statistics for a moment and look at it as a trader:

- **You are wrong more often than right.** On the fresh coins the price was higher in 46 % of the cases, against 48 % at any moment.
- **A few trades pay for all others.** Without the best 134 of 2,676 cases, the average is not +0.08 % but **−0.67 %**. Miss a handful of trades because you slept, and the whole year is gone.
- **Costs decide.** About 0.12 % per trade is already taken off. With 0.08 % left, paying one tenth more on the way in and out does matter.
- **They come together.** When Bitcoin breaks out, ten coins break out. You do not have ten bets, you have one large one.
- **A stop does not save it.** On the twelve coins a stop at 1.6 % would have been hit in half of the cases.

How much is a year of this worth, compared with how much it swings? If the trades were independent, a year's result divided by its usual swing is

$$ \frac{\text{left per trade}}{\text{spread per trade}} \times \sqrt{\text{trades per year}} $$

With 0.08 % left, a spread of 5 % and 900 trades that is $0.016 \times 30 = 0.48$. Trades that come together make it lower still. A value of 0.48 means: roughly every **third** year ends in a loss, even though the idea is real.

> [!question] Practice: A year of a small advantage
> In the app this gives a new task with new numbers each time.

> [!example] In the app: Research window tab
> The *Show me* button opens the Research window tab and outlines the part described here.
>
> **Try it yourself.** Choose the idea "New high of 200 candles", a holding time of 12 and your own markets. When the results are there, **Use in a strategy** hands exactly this rule to the Builder. Run it in the Backtest window first, unchanged: the trades must be the same as the cases.

## Step 9: Station 7: the decision

There are only three honest answers.

| Answer | When | What you do |
|---|---|---|
| **Bury it** | It failed clearly, or nothing is left after costs | Write down why. In a year you will have forgotten that you tried it |
| **Watch it** | Something is there, but not shown, or too small | Fix the rule and let the future be the exam |
| **Trade it small** | It passed everything, and you can live with its bad years | A size at which being wrong does not hurt |

**Our answer: watch it.** We had said in advance that both exams count, and one failed. What is left in the most recent data is 0.06 to 0.08 % per trade, about as much as a small mistake in our estimate of the costs.

What "watching" means in practice:

1. The rule stays as it is. Not one number changes.
2. From today every case goes into a list, with the price you would *really* have got.
3. Fix the date of the next look now, for example in twelve months. Looking every week is testing every week.
4. Write down now what would convince you, and what would end it.

The future is the only exam whose answers nobody has seen, you included.

**If you want to improve the idea**, there is a clean way: change it as much as you like on the data you have already used up, then find an exam it has never met. Other coins, other years, other markets. You run out of fresh data faster than out of ideas. Treat it like money.

## Step 10: Do it yourself

> [!example] Exercise: The judge without a wish
> Write `judge(test, limit=0.05)`. `test` is a dictionary with `diff` (difference in percent), `p` (how often chance does this, 0 to 1), `left` (percent after costs) and `years` (a list with the difference of each year). Return the list of the conditions that **failed**, by number: 1 (the difference is above zero and `p` is at most the limit), 2 (something is left), 3 (above zero in at least two thirds of the years). An empty list means passed.
>
> Start from:
> ```python
> def judge(test, limit=0.05):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> def judge(test, limit=0.05):
>     good_years = sum(y > 0 for y in test["years"])
>     passed = {
>         1: test["diff"] > 0 and test["p"] <= limit,
>         2: test["left"] > 0,
>         3: 3 * good_years >= 2 * len(test["years"]),
>     }
>     return [number for number, ok in passed.items() if not ok]
> ```

## Step 11: Work it by hand

1. An idea was found with +0.80 % per trade as the best of 100. In later data it brought +0.30 %. Costs are 0.12 % and are not taken off yet. With which number do you plan?
2. A useless idea has a chance of 5 in 100 to pass one exam. How likely does it pass two independent ones? Why are our two exams not quite independent of the first look?
3. A rule leaves 0.10 % per trade, the results spread by 4 %, and there are 400 independent trades a year. What is the year's result divided by its swing?
4. Exam A failed with 10 in 100. A friend says: "Then take only the ten best coins of it, there it works." What do you answer?

> [!info] Solutions
> 1. With 0.30 − 0.12 = **+0.18 %**, and better a little less. The +0.80 % contains the luck of having been picked.
> 2. 0.05 × 0.05 = 0.0025, **once in 400**. Exam A covers the same three years as the first look, and coins move together: other names, but partly the same days. Exam B covers other years, which makes it the more independent one.
> 3. 0.10 ÷ 4 × √400 = 0.025 × 20 = **0.5**. A bad year is nothing unusual.
> 4. Among twenty coins there are always ten better ones, also when the rule knows nothing. The choice was made with the answers on the table. It would need fresh data.

## Step 12: In short

- The first look tells you what deserves a second one. Its number is too good, always.
- Rule, markets, limits and date go on paper before the exam, not after.
- Plan with the later years. Here +0.52 % became +0.23 %.
- One exam failed and one passed. A small real effect looks exactly like this.
- "Failed" means "not shown". A test with little data fails real ideas too.
- Bury, watch or trade small. There is no fourth answer called "change it until it fits".

## Check yourself

**1. Why is the result of the first look too good?**

- A. Because the costs are missing
- B. Because the idea was picked from the top of a list, and whoever stands there was also lucky
- C. Because one-hour candles are too short

> [!success]- Answer
> **B. Because the idea was picked from the top of a list, and whoever stands there was also lucky** Good ideas with good luck stand at the top. The luck does not come back.

**2. When must the limits for passing be fixed?**

- A. Before the data of the exam is loaded
- B. After the first glance at the result
- C. They are not needed when there are many cases

> [!success]- Answer
> **A. Before the data of the exam is loaded** Whoever fixes the limit afterwards fixes it so that it fits.

**3. Exam A shows chance 10 in 100, the limit was 5. What does that mean?**

- A. The idea is proven to be worthless
- B. It has almost passed, so it counts as passed
- C. It was not shown. With so few independent days, a real small effect would often fail as well

> [!success]- Answer
> **C. It was not shown. With so few independent days, a real small effect would often fail as well** A test that finds a true effect only one time in three says little when it fails.

**4. The usual formula gives t = 2.08 for the same cases. Why does the lab say 10 in 100?**

- A. The lab uses higher costs
- B. The cases lie on only 601 days, because coins break out together
- C. The formula only works for shares

> [!success]- Answer
> **B. The cases lie on only 601 days, because coins break out together** 2,676 cases that happen together are far fewer independent ones.

**5. On the fresh coins, holding for 48 hours would have left more. What do you do?**

- A. Take 48 hours from now on
- B. Take the average of both
- C. Treat it as a new idea that needs its own fresh data

> [!success]- Answer
> **C. Treat it as a new idea that needs its own fresh data** It was found in the exam data, so the exam cannot confirm it.

**6. Which number do you plan with?**

- A. The one of the first look
- B. The average of all years, the first one included
- C. The one of the data that came after the find, after costs

> [!success]- Answer
> **C. The one of the data that came after the find, after costs** The year of the find is too kind to the idea.

---

Up: [[Academy Index]] · Previous: [[AC E1.7 Two markets that belong together|Two markets that belong together]] · Next: [[AC E1.9 Another market as a condition|Another market as a condition]]
