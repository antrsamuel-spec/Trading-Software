---
tags: [academy, lesson]
lesson: strength
path: optional
minutes: 50
source: frontend/src/academy/lessons/e3-3-strength.lesson
---

# E4.3 Who is strong, and who is gaining

> **In plain words:** Compare gold, Nvidia and a meme coin fairly by measuring moves in usual days, read every column of PERF and the map of who is gaining, and learn what a century of research says about strength, including where it fails.

Up: [[Academy Index]] · Previous: [[AC E4.2 Nights, weekends and the opening|Nights, weekends and the opening]] · Next: [[AC E4.4 Three times a day is not three times a year|Three times a day is not three times a year]]

| | |
|---|---|
| Path | Shares, gold and oil around the clock · optional · highly relevant |
| Kind | A tool of this app |
| Time | about 50 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson E4.3 · about the Terminal and Backtest window tabs |
| Demonstrations | 0 on the chart, 3 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 5.3 ATR and Bollinger Bands|ATR and Bollinger Bands]], [[AC 2.9 The whole market at a glance|The whole market at a glance]] and [[AC 6.9 The statistics you need|The statistics you need]]

> [!abstract]- Words used here
> - **Leverage**: Position size divided by the deposit for it.
> - **Volatility**: How much the price moves, in either direction.
> - **Usual move**: One standard deviation. In a bell curve, two of three days stay inside it.
> - **Priced in**: Already contained in the price, because many expect it.

## What you will learn

1. Percent is not fair
2. PERF, column by column
3. Sectors side by side
4. Who is gaining
5. Does strength last?
6. From a list to a rule
7. What fools you
8. Work it by hand
9. In short
10. Check yourself (7 questions)

## Step 1: Percent is not fair

In the last 30 days a small coin rose by 12 % and gold by 6 %. Which of the two was stronger?

By percent, the coin. But that coin usually moves 6 % **a day**. A move of 12 % in a month is nothing for it. Gold usually moves 1 % a day. For gold, 6 % in a month is a statement.

To compare fairly, divide each move by what is usual for that market over that time. What is usual grows with the **square root** of time, because up and down days partly cancel ([[AC 5.3 ATR and Bollinger Bands|ATR and Bollinger Bands]]):

$$ \text{size} = \frac{\ln(1 + r)}{\sigma_\text{day} \times \sqrt{\text{days}}} $$

$r$ is the move, $\sigma_\text{day}$ the usual size of one day.

> Coin: usual for 30 days is 6 % × √30 = 33 %. ln(1.12) = 11.3 %. Size: 11.3 ÷ 33 = **0.3**.
>
> Gold: usual for 30 days is 1 % × √30 = 5.5 %. ln(1.06) = 5.8 %. Size: 5.8 ÷ 5.5 = **1.1**.

Gold moved more than three times as unusually. A size of 1 is ordinary; about one move in three is larger. Beyond 2 it gets rare.

> [!question] Practice: How unusual is a move over many days?
> In the app this gives a new task with new numbers each time.

## Step 2: PERF, column by column

> [!example] In the app: PERF STOCKS
> The *Show me* button opens the Terminal tab, runs `PERF STOCKS` and outlines the part described here.
>
> **PERF** shows a list over days, weeks and months. Choose your own list, a class such as stocks, a sector such as chips, or all sectors side by side.

| Column | What it means |
|---|---|
| **24 hours … 1 year** | Change in percent. **The colour is the size**: strong colour from 2.5 usual moves on |
| **From the high** | Distance from the highest price of the last 365 days, or since the first day of trading |
| **Usual day** | The typical size of one day over the last 30 finished days |
| **Strength** | Place among the markets **shown**, 0 to 100 |
| **90 days** | The shape of the way |

So look at the colour first and at the number second. A pale +9 % is noise; a strong +4 % is not.

**How strength is calculated.** For 7, 30 and 90 days, every market of the list gets a place by its size: the strongest 100, the weakest 0. The places of 30 and 90 days count twice, the one of 7 days once.

$$ \text{strength} = \frac{1 \cdot P_7 + 2 \cdot P_{30} + 2 \cdot P_{90}}{5} $$

> Places 40, 90 and 80: (40 + 180 + 160) ÷ 5 = **76**. Strong for months, tired for a week.

> [!warning] Careful
> Strength compares only the markets in the list you chose. The strongest of ten falling chip makers still gets 100. Look at the percent columns before you call something strong.

## Step 3: Sectors side by side

`PERF STOCKS SECTORS` replaces single markets by their sectors. Each line is made of the eight busiest markets of the sector, and every one has the **same weight every day**.

Equal weight matters. In a sum weighted by size, one giant decides the sector. With equal weight the line answers a cleaner question: how did a typical chip maker do?

> A sector rises 5 % by weight and 0 % by equal weight. One company moved, not the sector.

Work from the top down:

1. **Class**: do stocks, coins or raw materials lead?
2. **Sector**: which part of the class leads? Click it.
3. **Market**: which one leads its sector, and is it the same one over 7, 30 and 90 days?

A market that is strong inside a strong sector has two winds behind it. One that is strong in a weak sector does it alone; look for its reason (`N` for the news).

## Step 4: Who is gaining

The table says who is strong **now**. The second view adds the direction.

![[fig-four-corners.svg]]
*Figure: Right: ahead of the average of the list. Up: that lead is growing. Because a lead must grow before it is large, markets tend to go round clockwise.*

The two axes, exactly:

- **To the right**: how far the market ran ahead of the average of this list over the last **50 days**, in usual moves of that lead.
- **Up**: how much that number changed over the last **10 days**.

> [!example] In the app: PERF STOCKS SECTORS ROTATION
> The *Show me* button opens the Terminal tab, runs `PERF STOCKS SECTORS ROTATION` and outlines the part described here.
>
> **Who is gaining.** Each point is a sector, its line the way of the last 20 days. Point at one to see its name and numbers.

| Corner | Meaning | Typical story |
|---|---|---|
| **Strong, gaining** (top right) | Ahead, and pulling away | The theme everyone talks about |
| **Strong, losing pace** (bottom right) | Still ahead, but the lead shrinks | Profits are taken |
| **Weak, falling behind** (bottom left) | Behind, and dropping back | Money leaves |
| **Weak, catching up** (top left) | Behind, but the gap closes | The first sign of a turn, or just a pause |

Three habits when you read it:

1. **Length before corner.** A point close to the middle is ordinary, whichever corner it is in. Only long distances mean something.
2. **The way, not the point.** A straight way outwards is a trend. A small curl around one place is noise.
3. **The rest of the list.** The average moves too. If one giant crashes, all others drift to the right without doing anything.

> [!info] Why clockwise?
> "Up" is the change of "right" over ten days. While up is positive, right must grow, so the point moves right. While up is negative, it moves left. That alone turns every path clockwise. It is geometry, not a law of markets: random prices turn clockwise too. A tool that sells this turning as a forecast sells arithmetic.

## Step 5: Does strength last?

This is one of the best studied questions in finance.

- **Three to twelve months: yes, on average.** Jegadeesh and Titman (1993) bought past winners and sold past losers among US shares and earned about 1 % a month before costs. The effect was found in many countries, in currencies, raw materials and later in coins ([[AC Q8.3 Momentum - winners against losers|Momentum: winners against losers]]).
- **Sectors carry much of it.** Moskowitz and Grinblatt (1999) showed that strong industries explain a large part of strong shares.
- **One week: often the opposite.** Shares that rose most in a week or a month tended to give some of it back (Jegadeesh 1990, Lehmann 1990). That is why the last month is often left out when strength is measured.
- **And sometimes it breaks.** After deep falls the weakest rise fastest. In 2009 momentum lost years of profit within three months.

And here? For the 80 busiest shares among these contracts, the strongest third was compared with the weakest third over the next five sessions, once a week:

| Strength measured over | Strong minus weak, next five sessions |
|---|---|
| 5 sessions | −0.8 % (−2.9 % to +1.4 %), 35 weeks |
| 21 sessions | +1.0 % (−1.2 % to +3.0 %), 32 weeks |
| 63 sessions | −0.2 % (−1.9 % to +1.7 %), 24 weeks |

The signs look like the research: a week back, a little was given back; a month back, a little continued. But every range includes zero by far. The difference between the two groups jumped by about 6 % from week to week, so an advantage of 0.3 % a week, which would be excellent, needs $(2 \times 6 / 0.3)^2 = 1{,}600$ weeks to be seen clearly. That is **thirty years**. One market with one year of data cannot answer this question. Hundreds of coins over six years can say more.

For coins the app has six years of data, also of those that disappeared. The Backtest window tests exactly this idea with them: **Ranking of many coins**.

> [!example] In the app: Backtest window tab
> The *Show me* button opens the Backtest window tab and outlines the part described here.
>
> Choose **Ranking of many coins**. There you set the score, how many days it looks back and how many markets are held. The test uses only what was known on each day.

## Step 6: From a list to a rule

"Buy what is strong" is not a rule yet. It needs five decisions, and each is a chance to fool yourself:

| Decision | A careful choice | The trap |
|---|---|---|
| **Which list?** | The largest by volume **on that day** | Today's list: it contains the winners because they won ([[AC Q7.8 Data pitfalls\|Data pitfalls]]) |
| **How far back?** | One value from research, such as 30 or 90 days | Trying 20 values and keeping the best |
| **How many?** | A third or a fifth of the list | Only the top one: a bet on a single name |
| **How long?** | Weekly or monthly | Daily: costs eat it |
| **Against what?** | Strong minus weak, or strong minus the average | Only the profit, in a year in which all rose |

> [!example] Exercise: Places and strength
> Write `strength(moves, usual)`. `moves` is a list with one row per market: its moves over 7, 30 and 90 days as fractions (0.12 is 12 %). `usual` holds each market's usual day as a fraction.
>
> 1. Size: `ln(1 + move) / (usual * sqrt(days))`.
> 2. For each of the three times give every market its place from 0 to 100: `100 * (number of smaller sizes + half the number of other equal sizes) / (number of markets - 1)`.
> 3. Return an array with `(1*P7 + 2*P30 + 2*P90) / 5` for every market.
>
> Start from:
> ```python
> import numpy as np
>
> def strength(moves, usual):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def strength(moves, usual):
>     m = np.asarray(moves, dtype=float)
>     days = np.array([7, 30, 90])
>     size = np.log1p(m) / (np.asarray(usual, dtype=float)[:, None] * np.sqrt(days))
>     n = len(m)
>     smaller = (size[:, None, :] > size[None, :, :]).sum(axis=1)
>     equal = (size[:, None, :] == size[None, :, :]).sum(axis=1) - 1
>     place = 100 * (smaller + equal / 2) / (n - 1)
>     return place @ np.array([1, 2, 2]) / 5
> ```

## Step 7: What fools you

- **The same thing twice.** TSLL is Tesla times two, SOXL is chips times three. In a list with both, one move fills two places. Take out the leveraged funds, or look at them alone ([[AC E4.4 Three times a day is not three times a year|Three times a day is not three times a year]]).
- **Young markets.** A contract that began 40 days ago has no 90-day place. It is ranked by the rest, which is less reliable.
- **Starting points.** "Up 30 % in 90 days" can come from one day 88 days ago. The little chart in the last column shows it at once.
- **The dollar.** Everything here is priced in dollars. If gold, the euro and coins all rise by a similar amount, one thing fell: the dollar ([[AC E3.6 Which currency is moving|Which currency is moving?]]).
- **Believing the map.** It describes the past 60 days. Nothing in it knows about tomorrow.

## Step 8: Work it by hand

1. A market usually moves 2 % a day. In 25 days it rose by 25 %. How large is that in usual moves? (Use the logarithm.)
2. Places: 7 days 100, 30 days 50, 90 days 25. What is its strength?
3. A sector of four equal-weighted shares: +8 %, 0 %, −1 %, +1 %. What did the sector do, and what does the middle say?
4. On the map a share stands far to the right and has fallen for eight days along the vertical axis. What happened to its lead?

> [!info] Solutions
> 1. ln(1.25) = 22.3 %. Usual: 2 % × √25 = 10 %. Size 2.2.
> 2. (100 + 100 + 50) ÷ 5 = 50.
> 3. Average +2 %; the two in the middle are at 0 % and +1 %, so +0.5 %. One share made the move.
> 4. It is still ahead, but the lead has been shrinking. It did not have to fall in price for that: the others may have caught up.

## Step 9: In short

- Measure moves in usual days before you compare markets.
- In PERF the colour is the unusualness, the number is the percent.
- Strength is a place in a list, not a property of the market.
- The map shows lead and change of lead. Turning clockwise is geometry.
- Strength over months lasted on average, for a century, with terrible exceptions. Over one week it often did not.

## Check yourself

**1. A market with a usual day of 3 % rises by 9.4 % in 9 days. Roughly how unusual is that?**

- A. 9.4 usual moves
- B. 3 usual moves
- C. 1 usual move

> [!success]- Answer
> **C. 1 usual move** ln(1.094) = 9 %. Usual for nine days: 3 % × √9 = 9 %.

**2. In a list of falling markets, one has strength 100. What do you know?**

- A. It is rising
- B. It fell least against its usual size
- C. It will rise next

> [!success]- Answer
> **B. It fell least against its usual size** Strength is only the place within the list.

**3. On the map most points move clockwise. What does that prove?**

- A. Money rotates from sector to sector in a fixed order
- B. Nothing: the vertical axis is the change of the horizontal one, so even random prices do it
- C. The list is well chosen

> [!success]- Answer
> **B. Nothing: the vertical axis is the change of the horizontal one, so even random prices do it** A growing lead pushes the point to the right, a shrinking one to the left.

**4. What does research say about the strongest shares of the last week?**

- A. They go on rising next week
- B. On average some of the move was given back
- C. They have no pattern at all, over any time

> [!success]- Answer
> **B. On average some of the move was given back** Over a week and a month reversal was found, over three to twelve months continuation.

**5. You test "buy the ten strongest of today's 80 largest shares" over the last year. What is wrong?**

- A. Ten are too many
- B. The 80 largest of today are known only today, and they are large partly because they rose
- C. One year is too long

> [!success]- Answer
> **B. The 80 largest of today are known only today, and they are large partly because they rose** Use the list as it was on each day of the test.

**6. A sector shows +6 % weighted by size and 0 % with equal weights. What happened?**

- A. One large company rose, a typical one did not
- B. The sector is strong
- C. The data are wrong

> [!success]- Answer
> **A. One large company rose, a typical one did not** With equal weights each company counts the same.

**7. Which of these is the more careful way to choose how far back strength looks?**

- A. Test 5 to 120 days in steps of 5 and take the best
- B. Take one value from earlier research, write it down, then test once
- C. Take the value that worked for the market you know best

> [!success]- Answer
> **B. Take one value from earlier research, write it down, then test once** Every value you try raises the chance that the best one is luck.

---

Up: [[Academy Index]] · Previous: [[AC E4.2 Nights, weekends and the opening|Nights, weekends and the opening]] · Next: [[AC E4.4 Three times a day is not three times a year|Three times a day is not three times a year]]
