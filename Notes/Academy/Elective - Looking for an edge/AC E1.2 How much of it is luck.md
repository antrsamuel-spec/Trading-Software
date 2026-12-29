---
tags: [academy, lesson]
lesson: edge-luck
path: optional
minutes: 50
source: frontend/src/academy/lessons/e4-2-luck.lesson
---

# E1.2 How much of it is luck?

> **In plain words:** Why 1,316 cases can be worth 870, how the app finds out what chance does by sliding the pattern along the history, and how many cases it takes to see an edge at all.

Up: [[Academy Index]] · Previous: [[AC E1.1 What followed every time|What followed every time?]] · Next: [[AC E1.3 Testing 129 ideas at once|Testing 129 ideas at once]]

| | |
|---|---|
| Path | Looking for an edge · optional · essential for this app |
| Kind | A tool of this app |
| Time | about 50 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson E1.2 · about the Research window and Robustness window tabs |
| Demonstrations | 0 on the chart, 1 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC E1.1 What followed every time|What followed every time?]] and [[AC 6.9 The statistics you need|The statistics you need]]

> [!abstract]- Words used here
> - **Stop-loss**: An order that closes a losing trade at a set price.

## What you will learn

1. The question behind every result
2. The usual formula, and why it fails
3. Slide the pattern
4. By hand, once
5. Is this method honest?
6. How sure is sure enough?
7. How many cases does it take?
8. The unseen part
9. One more look: the giants
10. Do it yourself
11. What research says
12. Work it by hand
13. In short
14. Check yourself (6 questions)

## Step 1: The question behind every result

You counted your cases, and the average is +0.5 %. Is that something, or nothing?

Averages are never exactly zero. Throw a coin a hundred times and you will not get fifty heads, but forty-six or fifty-three. The same is true for cases on a chart: pick a hundred moments with a dart, and what followed them will have some average, up or down. So the question is always the same:

> **How often would darts have done as well?**

If the answer is "23 times in 100", you have learned nothing. If it is "once in 3,000", something is going on, or you have thrown darts 3,000 times.

This lesson shows how the app answers it, why the usual formula gives the wrong answer for markets, and how many cases you need before you can see anything.

## Step 2: The usual formula, and why it fails

A statistics book gives you this. Take the average $m$ of your $n$ cases and their spread $s$ (standard deviation):

$$ t = \frac{m}{s / \sqrt{n}} $$

Beyond 1.96, chance does it less than 5 times in 100. Let us use it on a popular idea: **buy when a coin has fallen by more than 3 % within one hour**, hold for 12 hours. Twelve coins, one year to 24 December 2026:

> 283 cases, +0.66 % on average, spread 3.35 %. So $t = 0.66 / (3.35 / \sqrt{283})$ = **3.3**. Chance does that once in 1,000. A discovery!

Now look at the dates. These 283 cases lie on **71 different days**. On 28 February, 25 June, 20 November and 4 December there were twelve of them on one day. When Bitcoin falls, everything falls, and when it recovers twelve hours later, everything recovers. That is not twelve pieces of evidence. It is one, written down twelve times.

The formula believes that every case was a new throw of the coin. In markets three things break this belief:

1. **Cases come in bunches.** A wild day brings many, a quiet month none.
2. **Large moves come in bunches** too. A wild day is followed by a wild day.
3. **Markets move together.** Twelve coins are closer to two or three bets than to twelve.

And there is a fourth: the formula compares with **zero**. In a rising market every handful of darts lands above zero.

## Step 3: Slide the pattern

The app does not use a formula. It throws the darts, but in a clever way. It takes the **whole pattern** of your cases, exactly as they lie, with all the bunches, and slides it along the price history: one candle to the right, two candles, three, all the way round. At every position it measures the average again.

![[fig-event-slide.svg]]
*Figure: The same pattern of cases at three positions. The gaps between the cases stay the same, only the prices underneath change.*

What happens at the other positions is luck by construction: the pattern no longer knows anything about the prices under it. But it is the *right kind* of luck, because the cases still come in the same bunches and the prices still have their wild days in a row. With several markets, all of them are slid together, so that what happened at the same time stays at the same time.

Then two numbers are enough:

- **z**: how far your real average is from the average of all positions, measured in their standard deviations.
- **Chance does this in**: the share of positions that are at least as far away, on either side.

$$ z = \frac{m_\text{real} - \overline{m}_\text{slid}}{\text{sd}(m_\text{slid})} \qquad p = \frac{1 + \text{positions as far away}}{1 + \text{all positions}} $$

For our idea the answer changes a lot:

| | Usual formula | Sliding |
|---|---|---|
| One year, 283 cases | 3.3, "once in 1,000" | 2.1, **once in 27** |
| Three years, 1,316 cases on 336 days | 3.1, "once in 440" | 2.4, **once in 51** |

Same prices, same cases. The formula made the evidence look about 40 times stronger than it is in one year, and 9 times in three.

You can also say what the cases are really **worth**. The averages of the slid patterns of the one-year test spread by 0.35 %. If all cases were independent, 0.20 % would be expected. So the 283 cases carry the information of about $283 \times (0.20/0.35)^2$, or **93** independent ones. (The app works with the unrounded numbers.)

## Step 4: By hand, once

Twelve candles, and the move of each in percent. The condition came true three times, just before candles 3, 6 and 10:

| Candle | 1 | 2 | **3** | 4 | 5 | **6** | 7 | 8 | 9 | **10** | 11 | 12 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Move | 0.4 | −0.2 | **0.9** | 0.1 | −0.5 | **0.8** | −0.1 | 0.3 | −0.7 | **0.6** | −0.3 | −0.1 |

The real average is (0.9 + 0.8 + 0.6) / 3 = **0.77**. Now slide by one: candles 4, 7 and 11 give (0.1 − 0.1 − 0.3) / 3 = −0.10. Slide by two: 5, 8 and 12 give −0.10. Slide by three: 6, 9 and 1 (it goes round) give 0.17. All twelve positions:

> **0.77**, −0.10, −0.10, 0.17, 0.10, 0.30, −0.23, 0.17, 0.10, 0.23, 0.27, −0.47

The other eleven are 0.04 on average, so the real one is 0.73 away from what luck gives. The furthest of the others is −0.47, which is 0.51 away. None of the eleven is as far. So:

$$ p = \frac{1 + 0}{1 + 11} = \frac{1}{12} \approx 8 \text{ times in } 100 $$

The best of all positions, and still not convincing. With twelve candles nothing ever could be: the smallest possible answer is 1 in 12. **A short history cannot prove anything, however good it looks.**

## Step 5: Is this method honest?

A test for luck can be tested itself. Feed it prices that contain no edge at all and count how often it cries "found something" at the 5 % limit. It should do so 5 times in 100, not more and not less. We made 250 price histories of each of four kinds and tried six ideas on each:

| Made-up prices without any edge | Sliding cries wolf | The usual formula |
|---|---|---|
| Calm and even | 5.0 % | 6.6 % |
| With giant single moves | 4.8 % | 6.4 % |
| With wild and quiet times in bunches | 6.0 % | 5.9 % |
| Rising steadily | 4.6 % | **81.5 %** |

Look at the last line. In a market that simply rises, the usual formula declares four of five useless ideas a discovery, because it compares with zero. That is how most backtests in rising years become "strategies".

(On a single market without a trend the usual formula is not bad. It fails when markets rise, and when many markets are thrown together.)

## Step 6: How sure is sure enough?

One idea, tested once: $|z|$ of **1.96** or more, which is 5 in 100. But you will not test one idea. After 14 useless ones the chance that at least one passes is a half:

$$ 1 - 0.95^{14} = 51\,\% $$

So the bar has to rise with the number of attempts. The simplest rule divides the 5 % by that number (Bonferroni):

| Ideas tried | 1 | 5 | 10 | 30 | 100 | 1,000 |
|---|---|---|---|---|---|---|
| Needed $\lvert z\rvert$ | 1.96 | 2.58 | 2.81 | 3.14 | 3.48 | 4.06 |

> [!question] Practice: How likely is a lucky hit?
> In the app this gives a new task with new numbers each time.

The app keeps this count for you. Every different rule you test, in the lab, the backtest or the optimiser, goes into the **research log** (Robustness window, at the bottom), and **Rules tried so far** is filled in from there. The honest version of our idea: it was not the first we tried. As the fifth idea it needs 2.58, and 2.1 and 2.4 are both below that.

> [!example] In the app: Research window tab
> The *Show me* button opens the Research window tab and outlines the part described here.
>
> **Rules tried so far.** The number comes from the research log. **New question** starts a new count, but only do that for a really new idea, not for the old one with another setting.

## Step 7: How many cases does it take?

The other side of the coin: the edge may be real, and you cannot see it. Suppose an idea earns 0.12 % per trade more than any other moment, just the costs. And the moves of a coin over 12 hours spread by 3.4 %. How many independent cases until that shows four times out of five?

$$ n = \left(\frac{(1.96 + 0.84) \times s}{\text{edge}}\right)^2 = \left(\frac{2.8 \times 3.4}{0.12}\right)^2 \approx 6{,}300 $$

(The 0.84 is for the "four out of five".) And these would have to be independent. Twelve coins together would need many more, because they repeat each other: for RSI below 30 the page says **about 26,000 cases, which would take 27 years**.

> [!question] Practice: How many cases do you need?
> In the app this gives a new task with new numbers each time.

Three consequences, and they are the most useful part of this lesson:

- **Small edges cannot be proven in one market in one year.** If a page shows you one, it was found by luck or it is much larger than you think.
- **"Not significant" does not mean "does not exist".** It means: this data cannot say. The page writes the smallest difference that would usually have shown.
- **Halve the spread, need a quarter of the cases.** That is why short holding times, many markets that do *not* move together, and comparisons with the same hour are worth more than another year of the same.

## Step 8: The unseen part

Sliding protects you from luck in **one** look. It cannot protect you from yourself: from looking, changing, and looking again. Against that there is only one remedy, and it is old. Put a part of the data away and do not look at it.

The app judges your condition on the first 70 % and shows the last 30 % next to it. Read them like this:

| First part | Unseen part | What it means |
|---|---|---|
| Chance does it often | whatever | Stop. The unseen part cannot rescue it |
| Beyond the needed z | same direction, pays its costs | Worth testing harder |
| Beyond the needed z | same direction, smaller than costs | Real perhaps, but not a trade |
| Beyond the needed z | other direction | Found by searching, or the market changed |

> [!warning] Careful
> The unseen part is unseen **once**. If you change the condition after looking at it, it has become part of the search. Then only new time, or markets you have never used for this idea, are really unseen.

## Step 9: One more look: the giants

Take the best 5 % of the cases away. For our idea over three years these are 66 of 1,316:

> With all cases: +0.31 % left after costs. Without the best 66: **−0.32 %**.

So the whole result hangs on being there on a handful of days. By year it was +1.08 % better than any moment in 2024, −0.49 % in 2025, +0.63 % in 2026. An idea like this may still be real: buying panic is paid because it is unpleasant. But you must be able to live through the year in between, and to buy on the worst day of it.

## Step 10: Do it yourself

> [!example] Exercise: Slide the pattern yourself
> Write `slide_test(moves, cases, near)`. `moves[t]` is the move after candle `t`, `cases` the list of candles that are cases. Slide the pattern by every `s` from `near + 1` to `n - near - 1`, going round the end, and return two numbers: `z` and `p`, both as defined above. Use the standard deviation of all slid averages (numpy's default).
>
> Start from:
> ```python
> import numpy as np
>
> def slide_test(moves, cases, near=0):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def slide_test(moves, cases, near=0):
>     moves, cases = np.asarray(moves, dtype=float), np.asarray(cases)
>     n = len(moves)
>     real = moves[cases].mean()
>     luck = np.array([moves[(cases + s) % n].mean() for s in range(near + 1, n - near)])
>     z = (real - luck.mean()) / luck.std()
>     far = np.abs(luck - luck.mean()) >= abs(real - luck.mean()) - 1e-12
>     return z, (far.sum() + 1) / (len(luck) + 1)
> ```

## Step 11: What research says

- The idea of moving one series against another to see what luck does is a **permutation test**. That single values must not be torn out of a series that hangs together in time, and that whole blocks have to be kept, goes back to Künsch (*Annals of Statistics*, 1989) and to Politis and Romano (*Journal of the American Statistical Association*, 1994).
- Harvey, Liu and Zhu (*Review of Financial Studies*, 2016) counted over 300 published "factors" that explain share returns. Taking the number of attempts into account, they ask for a t-value above **3.0** instead of 2, and conclude that most of the published findings are likely false.
- McLean and Pontiff (*Journal of Finance*, 2016) followed 97 published effects: outside the original data they were 26 % smaller, and after publication 58 % smaller.

## Step 12: Work it by hand

1. An idea has 400 cases with a spread of 2.0 % and an average of +0.18 % above any moment. Calculate $t$ with the usual formula. The slid averages spread by 0.16 %. Calculate $z$. What do you conclude?
2. How many independent cases are the 400 worth?
3. You have tried 10 ideas. The best has $z$ = 2.6. Is it enough?
4. A rule trades once a week and its result spreads by 5 % per trade. How many years until an edge of 1 % per trade shows four times out of five?

> [!info] Solutions
> 1. $t = 0.18 / (2.0/20)$ = **1.8**. $z = 0.18 / 0.16$ = **1.1**. The usual formula says "nearly", sliding says "nothing". The cases are bunched.
> 2. Independent cases would give a spread of 0.10 %. So $400 \times (0.10/0.16)^2$ = **156**.
> 3. No. Ten ideas need 2.81.
> 4. $n = (2.8 \times 5 / 1)^2$ = **196** trades, so nearly **four years**. And an edge of 1 % per trade would be a very good one.

## Step 13: In short

- Ask how often darts would have done as well.
- The usual formula takes every case for a new throw. Bunches, common moves and rising markets make it lie, up to four times out of five.
- Sliding the whole pattern along the history keeps everything that belongs to luck.
- The more you try, the higher the bar. The research log counts for you.
- Small edges need thousands of cases. "Not shown" is not "not there".

## Check yourself

**1. Twelve coins fall together and all of them give a case on the same day. How much evidence is that?**

- A. Twelve pieces, one for each coin
- B. Closer to one piece, because they moved together
- C. None, such days must be left out

> [!success]- Answer
> **B. Closer to one piece, because they moved together** What happens at the same time for the same reason counts once.

**2. Why does the app slide the whole pattern of cases instead of mixing the cases at random?**

- A. So that the bunches of cases and the wild days in the prices stay as they are
- B. Because mixing would take too long
- C. To give every market the same number of cases

> [!success]- Answer
> **A. So that the bunches of cases and the wild days in the prices stay as they are** Mixing destroys the bunches, and then luck looks smaller than it is.

**3. Prices rose steadily for a year. What does the usual formula do with useless ideas?**

- A. It finds hardly any
- B. It finds about 5 in 100, as it should
- C. It calls most of them a discovery

> [!success]- Answer
> **C. It calls most of them a discovery** It compares with zero. In our test it cried wolf in 81.5 % of the cases.

**4. You tried 30 ideas and one has z = 2.4. What now?**

- A. It is significant, because 2.4 is more than 1.96
- B. It is not enough: 30 ideas need about 3.14
- C. It depends on the holding time

> [!success]- Answer
> **B. It is not enough: 30 ideas need about 3.14** With 30 useless ideas one or two pass 1.96 by luck.

**5. The page says "chance does this 40 of 100". What may you conclude?**

- A. The condition certainly does not work
- B. This data does not show anything; a small effect could still exist
- C. You need a longer holding time

> [!success]- Answer
> **B. This data does not show anything; a small effect could still exist** Not shown is not the same as not there. But without evidence there is nothing to trade either.

**6. When is the unseen part no longer unseen?**

- A. After a year
- B. As soon as you change the idea because of what you saw there
- C. When it is shorter than 30 %

> [!success]- Answer
> **B. As soon as you change the idea because of what you saw there** From then on it is part of the search.

---

Up: [[Academy Index]] · Previous: [[AC E1.1 What followed every time|What followed every time?]] · Next: [[AC E1.3 Testing 129 ideas at once|Testing 129 ideas at once]]
