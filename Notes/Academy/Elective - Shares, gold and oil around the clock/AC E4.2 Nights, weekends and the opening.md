---
tags: [academy, lesson]
lesson: closed-exchange
path: optional
minutes: 55
source: frontend/src/academy/lessons/e3-2-closed-exchange.lesson
---

# E4.2 Nights, weekends and the opening

> **In plain words:** Split every day into the night and the session, read NITE and GAPS, see what one year of 200 contracts says about gaps and weekends, and turn a hunch about the opening into a test that can fail.

Up: [[Academy Index]] · Previous: [[AC E4.1 A contract that never closes on a market that does|A contract that never closes on a market that does]] · Next: [[AC E4.3 Who is strong, and who is gaining|Who is strong, and who is gaining]]

| | |
|---|---|
| Path | Shares, gold and oil around the clock · optional · highly relevant |
| Kind | A tool of this app |
| Time | about 55 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson E4.2 · about the Terminal, Builder window and Backtest window tabs |
| Demonstrations | 0 on the chart, 2 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC E4.1 A contract that never closes on a market that does|A contract that never closes on a market that does]], [[AC 6.9 The statistics you need|The statistics you need]] and [[AC 6.10 Optimizing without fooling yourself|Optimizing without fooling yourself]]

> [!abstract]- Words used here
> - **Funding**: A regular payment between buyers and sellers of a perpetual future.
> - **Market maker**: A trader who keeps both buy and sell orders waiting and earns the gap between them.
> - **Stop-loss**: An order that closes a losing trade at a set price.

## What you will learn

1. Two days in one
2. What a year looked like
3. NITE: tonight
4. GAPS: all nights of one market
5. Does the session answer the night?
6. Does the weekend know Monday?
7. Code it
8. From a hunch to a test
9. What fools you
10. Work it by hand
11. In short
12. Check yourself (6 questions)

## Step 1: Two days in one

A share has two lives. For six and a half hours thousands of traders set its price in New York. For the other seventeen and a half, and all weekend, the exchange is shut, and only the contract goes on.

So every move from one close to the next has two parts:

![[fig-night-session.svg]]
*Figure: Night: from the close to the next opening. Session: from the opening to the close.*

$$ 1 + r_\text{day} = (1 + r_\text{night}) \times (1 + r_\text{session}) $$

> Close 101.50, opening 104.00, next close 102.40. Night: 104.00 ÷ 101.50 − 1 = **+2.46 %**. Session: 102.40 ÷ 104.00 − 1 = **−1.54 %**. Whoever reads only the closing prices sees +0.89 % and misses the story.

> [!question] Practice: The night and the session
> In the app this gives a new task with new numbers each time.

Why should the two behave differently? Because different things happen in them, and different people trade.

| | Night | Session |
|---|---|---|
| **News** | Company results come after the close or before the opening; Asia and Europe are awake | US figures, speeches |
| **Who trades** | Few, often private traders | Funds, banks, market makers |
| **Can the price be checked?** | No ([[AC E4.1 A contract that never closes on a market that does\|A contract that never closes on a market that does]]) | Yes, every second |
| **Orders in the book** | Thin | Deep |

## Step 2: What a year looked like

These numbers come from 190 contracts on US shares and funds, 229 nights up to 24 December 2026. Funds that multiply something are left out. The script is part of the project, so anyone can calculate them again.

- **42 % of all movement happened while the exchange was closed.** (Movement: the sum of squared moves, so that up and down do not cancel.)
- A usual night was ±3.0 %, a usual session ±3.6 %. A weekend or holiday moved ±3.6 %, a single night ±2.8 %. A weekend is three nights long, but not three times as wild.
- The average night was +0.05 % (−0.17 % to +0.27 %), the average session −0.09 % (−0.34 % to +0.15 %). Both ranges in brackets include zero, so one year is too short to call either part "the good one".

> [!warning] Careful
> All shares go up and down on the same nights. 190 contracts on one night are not 190 independent cases, they are closer to one. That is why every interval in this lesson is made by drawing whole **days** again and again ([[AC Q2.4 The bootstrap and permutation tests|The bootstrap and permutation tests]]), and why it is so wide.

## Step 3: NITE: tonight

> [!example] In the app: NITE US
> The *Show me* button opens the Terminal tab, runs `NITE US` and outlines the part described here.
>
> **NITE** compares every contract with the price at which its exchange closed last. The buttons switch to Korea, Hong Kong, Taiwan, China, raw materials and currencies.

| Column | Question it answers |
|---|---|
| **At the close** | Where did this contract stand when the exchange shut? |
| **Since the close** | How far has it come since? |
| **In usual days** | Is that much **for this market**? 1 is an ordinary day |
| **Opening gap** and **Since the opening** | Shown while the exchange is open: the two parts, separately |
| **Volume, 24 h** | How many dollars stand behind it? |
| **Funding** | Does one side already pay to stay in? |

Read it in this order:

1. **The line on top**: is the exchange closed, and how many are higher? If 45 of 60 are up, the night is about the market, not about your share.
2. **In usual days.** +3 % in a fund on the S&P 500 is three usual days and wants an explanation. +3 % in a small chip maker is half an ordinary day.
3. **Volume.** A move on two million dollars is a move of a few people.
4. Then **News** (`N`) for that market. A large night without a headline is the interesting case, not the ordinary one.

## Step 4: GAPS: all nights of one market

> [!example] In the app: TSLA GAPS
> The *Show me* button opens the Terminal tab, runs `TSLA GAPS` and outlines the part described here.
>
> **GAPS** cuts the whole history of one contract into nights and sessions. The buttons keep only single nights, or only weekends and holidays.

**The lines** show what 1 dollar would have become if it had been held only at night, only in the sessions, or all the time. No costs are included, and that is a large caveat: "only at night" means two trades a day, about 0.2 % every day in fees and spread.

**The table** sorts the nights into four groups and shows the average session after each. The column **Chance** says by how much the average can be off through luck alone. An average smaller than its chance is written in grey: it means nothing yet.

**The link** is the correlation between a night and the session after it.

- Clearly above zero: sessions tend to go on in the night's direction.
- Clearly below zero: they tend to take the night back.
- Closer to zero than the number behind "chance": no sign of either.

> Tesla, 229 nights since 29 January 2026: link 0.11, chance 0.13. No sign that a night says anything about the session. That is the usual result.

How is the chance number made? For two things that have nothing to do with each other, 95 of 100 samples of $n$ pairs give a correlation between ±$1.96/\sqrt{n}$. With 229 nights that is ±0.13. With 47 weekends it is ±0.29: even a link of 0.25 would be nothing special.

> [!question] Practice: How many look good by luck?
> In the app this gives a new task with new numbers each time.

> [!tip] Tip
> The dots at the bottom show each night with the session after it. Look for a cloud without direction first. If the link hangs on two or three dots far outside, it is not a pattern, it is two or three events.

## Step 5: Does the session answer the night?

Now all contracts together, which is where such a question belongs.

| Question | Result |
|---|---|
| How much of a night does the next session add? | 1.5 % of its size (−9 % to +13 %) |
| The same without the move that all had in common | 0.8 % (−7 % to +9 %) |
| After a night of more than twice the usual size | The session went +0.35 % in the night's direction (−0.26 % to +0.97 %) |
| The same without the common move | +0.04 % (−0.52 % to +0.60 %) |

All four ranges include zero. In this year a night said **nothing** about the session after it. Neither "gaps get filled" nor "gaps go on" can be read from it.

What did others find, over decades and with real shares?

- Lou, Polk and Skouras (Journal of Financial Economics, 2019) split US share returns the same way. Shares that did well **at night** kept doing well at night, for years, and lost during the sessions, and the other way round. They explain it with two groups of traders pulling in opposite directions: a tug of war.
- They warn at the same time that trading costs eat most of it, because catching only one half means trading twice a day.

One year of contracts is far too little to confirm or refute that. It is enough to see that no simple rule such as "gaps get filled" jumps out.

## Step 6: Does the weekend know Monday?

This question can only be asked since these contracts exist: on Sunday there is a price, on Monday morning there is the truth. For 48 weekends, compare how far the contract had moved at a certain moment with where it stood at Monday's opening.

| New York time | Usual size so far | Left on Monday, on average | Link with Monday |
|---|---|---|---|
| Saturday 12:00 | ±1.5 % | 1.08 (0.25 to 2.08) | 0.44 |
| Sunday 12:00 | ±1.5 % | 1.23 (0.38 to 1.96) | 0.51 |
| Sunday 21:00 | ±1.8 % | 1.44 (0.87 to 1.99) | 0.71 |
| Monday 04:00 | ±2.3 % | 1.27 (0.88 to 1.66) | 0.79 |
| Monday 09:00 | ±3.1 % | 1.11 (0.97 to 1.22) | 0.96 |

How to read the third column: 1 means the weekend price was right on average. 0.5 means half of every weekend move was gone by Monday. Above 1 means the weekend moved too little.

Two things can be said, and one cannot.

- **The weekend price was a real opinion.** On Sunday at noon its link with Monday's opening was 0.51, so it explained about a quarter (0.51² = 0.26) of what came. On Monday at 9:00, with the first traders of New York awake, it was more than nine tenths.
- **It did not overshoot.** "Weekend moves are always taken back" is wrong for these 48 weekends. In the middle estimate Monday even added something.
- **Whether it regularly moves too little, nobody can say yet.** The ranges are wide, and every one of them includes 1.

> [!info] Why this is not a trade yet
> A number of 1.4 on Sunday evening looks like an invitation: buy what has risen since Friday, sell at Monday's opening. Four things stand in the way. The range includes 1, so it may be luck. You do not get the average, you get single weekends, and one of them has the news of the year in it. Fee and spread are paid twice, at the time with the fewest orders. And the number was found by looking: a rule has to be written down first and then judged on weekends that come later ([[AC Q8.7 Locked rules and a counter that cannot forget|Locked rules and a counter that cannot forget]]). There is one more reason for care: during the first 21 of the 48 weekends the index stood still while the exchange was closed.

## Step 7: Code it

> [!example] Exercise: Nights, sessions and the link
> You get `closes` and `opens`, two lists of the same length: `opens[i]` and `closes[i]` belong to session `i`, and `dividends[i]` is the dividend paid in the night **before** session `i`, as a share of the price. Write `night_link(opens, closes, dividends)` that returns a tuple `(nights, sessions, link, chance)`:
>
> - `nights`: for `i = 1 … n-1`, opening ÷ previous close − 1, plus the dividend
> - `sessions`: for the same `i`, close ÷ opening − 1
> - `link`: their correlation, `chance`: 1.96 ÷ √(number of nights)
>
> Start from:
> ```python
> import numpy as np
>
> def night_link(opens, closes, dividends):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def night_link(opens, closes, dividends):
>     o, c, d = (np.asarray(x, dtype=float) for x in (opens, closes, dividends))
>     nights = o[1:] / c[:-1] - 1 + d[1:]
>     sessions = c[1:] / o[1:] - 1
>     return nights, sessions, float(np.corrcoef(nights, sessions)[0, 1]), 1.96 / np.sqrt(len(nights))
> ```

## Step 8: From a hunch to a test

Suppose GAPS shows, for some market, that sessions often take back large nights. Turn it into a rule that a machine can follow:

1. **The measure.** In the Builder, group **Home exchange**: *change since its close, opening gap, last session* with the output **since close**, and *minutes since the opening / until the close* with the output **since open** for the moment.
2. **The rule.** "Ten minutes after the opening, if the contract stands more than 2 % above the last close, sell. Close the position at the end of the session."
3. **The number of cases.** Large nights are rare: in a year perhaps 15 per share. Count them **before** you look at the profit.
4. **Costs.** Stops and market orders right after the opening are filled in the widest minutes of the day.
5. **The verdict.** Backtest on the first two thirds of the time, look once at the last third ([[AC 6.10 Optimizing without fooling yourself|Optimizing without fooling yourself]]), and count how many versions you tried ([[AC Q8.7 Locked rules and a counter that cannot forget|Locked rules and a counter that cannot forget]]).

> [!warning] Careful
> **The results season.** Most of the largest nights are nights in which a company published its numbers. A rule on large gaps is therefore mostly a rule on company results. Look at the days it traded before you believe it: if ten of fourteen are results, that is the rule you really have.

## Step 9: What fools you

| Trap | How to notice it |
|---|---|
| **Dividends** read as nightly losses | GAPS adds them back; home-made tables often do not |
| **Splits** read as crashes | A gap of a round ratio after a pause ([[AC E4.1 A contract that never closes on a market that does\|A contract that never closes on a market that does]]) |
| **One night counted 200 times** | Group by date before you average |
| **Closing time** | A half day before Christmas ends at 13:00 in New York; clocks change on different days in Europe and the USA |
| **The index before May 2026** | It stood still at night. Weekend moves of that time cannot be compared with later ones |
| **Coins** | They have no closing time, but New York's hours still matter for them: `BTC GAPS` shows them against those hours |

## Step 10: Work it by hand

1. Close 240.00, next opening 235.20, next close 239.90. Night, session and the whole day?
2. 64 weekends show a link of −0.20 between the weekend and the session after it. What does chance reach with 64 cases?
3. A rule trades the night only: buy at the close, sell at the opening. Fee 0.05 % and spread cost 0.02 % on each trade. What does it cost in a year of 251 sessions?
4. In NITE 52 of 60 contracts are higher, by 0.9 usual days in the middle. Your share is up 0.8 usual days. What do you know about your share?

> [!info] Solutions
> 1. Night: 235.20 ÷ 240 − 1 = −2.00 %. Session: 239.90 ÷ 235.20 − 1 = +2.00 %. Day: −0.04 %.
> 2. 1.96 ÷ √64 = 0.245. A link of −0.20 is inside.
> 3. Two trades a night: 2 × 0.07 % × 251 = 35 % a year.
> 4. Almost nothing. It did what all did.

## Step 11: In short

- Every day has a night and a session; closing prices hide which one moved.
- Two fifths of all movement came while the exchange was shut. A usual night is almost as large as a usual session.
- NITE shows tonight, GAPS the past of one market. Always compare a link with what chance reaches.
- Weekend prices are opinions of few. They pointed the right way more often than not, and explained about a quarter of Monday's opening.
- A gap rule has few cases, high costs and usually trades company results. Test it, and count your tries.

## Check yourself

**1. A contract closes at 50 and opens at 52. At the next close it is at 50.96. The session made:**

- A. +1.92 %
- B. −2.00 %
- C. +4.00 %

> [!success]- Answer
> **B. −2.00 %** 50.96 ÷ 52 − 1 = −2 %. +1.92 % is the whole day from close to close.

**2. GAPS shows a link of −0.15 with 100 nights. What does it say?**

- A. Sessions take the night back
- B. Nothing: with 100 nights chance alone reaches ±0.20
- C. Nights and sessions move together

> [!success]- Answer
> **B. Nothing: with 100 nights chance alone reaches ±0.20** 1.96 ÷ √100 = 0.196. The link is inside that range.

**3. Why are 200 shares on the same night not 200 independent cases?**

- A. Because some are too small
- B. Because they mostly move for the same reason that night
- C. Because the exchange was closed

> [!success]- Answer
> **B. Because they mostly move for the same reason that night** A market move hits all of them. The number of nights counts, not the number of shares.

**4. "Held only at night" doubled the money in a year, on paper. What is missing first?**

- A. Costs: it buys and sells every single day
- B. The dividends
- C. The time zone

> [!success]- Answer
> **A. Costs: it buys and sells every single day** About 250 round trips a year. At 0.14 % each that is a third of the money.

**5. In NITE a fund on the S&P 500 is up 2.4 % and a small chip maker 4 %. Which is more unusual?**

- A. The chip maker, 4 % is more than 2.4 %
- B. Look at "In usual days": most likely the fund
- C. Both are the same

> [!success]- Answer
> **B. Look at "In usual days": most likely the fund** A usual day of such a fund is below 1 %, one of a small chip maker often 5 % and more.

**6. On Sunday evening a contract stands 5 % higher. A friend sells it, "because weekend moves are always taken back". What do the 48 weekends say?**

- A. The friend is right
- B. On average the move was still there on Monday; a single weekend can do anything
- C. The index price confirms the move, so it will hold

> [!success]- Answer
> **B. On average the move was still there on Monday; a single weekend can do anything** The average share that was left was not below 1. And at that time the index follows the contract itself, so it confirms nothing.

---

Up: [[Academy Index]] · Previous: [[AC E4.1 A contract that never closes on a market that does|A contract that never closes on a market that does]] · Next: [[AC E4.3 Who is strong, and who is gaining|Who is strong, and who is gaining]]
