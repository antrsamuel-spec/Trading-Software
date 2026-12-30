---
tags: [academy, lesson]
lesson: one-bet-or-ten
path: optional
minutes: 45
source: frontend/src/academy/lessons/e3-5-one-bet-or-ten.lesson
---

# E4.5 One bet or ten? What moves together

> **In plain words:** Coins, chip makers, gold and the euro in one table: find out which positions are really the same bet, take the common move out of a price, and see what is left that only this market did.

Up: [[Academy Index]] · Previous: [[AC E4.4 Three times a day is not three times a year|Three times a day is not three times a year]] · Next: [[AC E4.6 Funding, dividends and splits in a test|Funding, dividends and splits in a test]]

| | |
|---|---|
| Path | Shares, gold and oil around the clock · optional · highly relevant |
| Kind | A tool of this app |
| Time | about 45 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson E4.5 · about the Terminal and Portfolio window tabs |
| Demonstrations | 0 on the chart, 2 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC E4.3 Who is strong, and who is gaining|Who is strong, and who is gaining]], [[AC 2.10 Know the coin, and compare it|Know the coin, and compare it]] and [[AC Q2.5 Linear regression|Linear regression]]

> [!abstract]- Words used here
> - **Leverage**: Position size divided by the deposit for it.
> - **Funding**: A regular payment between buyers and sellers of a perpetual future.
> - **Stop-loss**: An order that closes a losing trade at a set price.

## What you will learn

1. Five positions, one bet
2. What moved with what
3. How many bets are there?
4. How far, not only how closely
5. Taking the common move out
6. Links change
7. From a link to an idea
8. Work it by hand
9. In short
10. Check yourself (6 questions)

## Step 1: Five positions, one bet

You are long Bitcoin, Ether, Coinbase, Strategy and a fund on the Nasdaq. Five markets, two asset classes, a coin exchange and a software company: it feels spread out. On a day when investors sell risk, all five fall together.

The number for this is **correlation**: +1 means two markets always move in step, 0 means they have nothing to do with each other, −1 means they move in opposite directions. The lesson [[AC 2.10 Know the coin, and compare it|Know the coin, and compare it]] introduced it for coins. With shares, metals and currencies on the same exchange it becomes much more useful, because now there **are** things that move differently.

> [!example] In the app: CORR STOCKS 90D
> The *Show me* button opens the Terminal tab, runs `CORR STOCKS 90D` and outlines the part described here.
>
> **CORR** shows every pair of a list. The stronger the colour, the closer the two move. Choose a ready-made list or one of your own: `CORR` and its name.

## Step 2: What moved with what

Daily changes from close to close in New York, the last 90 sessions up to 24 December 2026:

| | BTC | MSTR | SPY | NVDA | TSLA | XAU | CL |
|---|---|---|---|---|---|---|---|
| **Bitcoin** | 1 | 0.90 | 0.51 | 0.47 | 0.36 | 0.39 | 0.01 |
| **Strategy** | 0.90 | 1 | 0.54 | 0.49 | 0.35 | 0.47 | −0.01 |
| **S&P 500 fund** | 0.51 | 0.54 | 1 | 0.77 | 0.67 | 0.47 | −0.25 |
| **Nvidia** | 0.47 | 0.49 | 0.77 | 1 | 0.60 | 0.36 | −0.13 |
| **Tesla** | 0.36 | 0.35 | 0.67 | 0.60 | 1 | 0.25 | −0.12 |
| **Gold** | 0.39 | 0.47 | 0.47 | 0.36 | 0.25 | 1 | −0.33 |
| **US oil** | 0.01 | −0.01 | −0.25 | −0.13 | −0.12 | −0.33 | 1 |

What the table says:

- **Strategy is Bitcoin.** 0.90, although it is listed among software companies. Coinbase stands at 0.81.
- **Bitcoin and US shares share about a quarter of their moves** (0.51² = 0.26). The rest is their own business.
- **Gold was no counterweight.** It moved with shares and coins in these months, although many people buy it for the opposite. The number for the last ten years would be closer to zero.
- **Oil went its own way**, slightly against everything else.

> [!tip] Tip
> Make a list of your own positions in `W` and open `CORR` with its name. Everything above 0.7 is, for the size of your risk, almost one position.

## Step 3: How many bets are there?

For $N$ equal positions whose pairs correlate by $\rho$ on average, the number of truly independent ones is

$$ N_\text{eff} = \frac{N}{1 + (N - 1)\,\rho} $$

> Five positions with 0.6 between them: 5 ÷ (1 + 4 × 0.6) = **1.5** bets. Ten with 0.6: 1.6. More of the same does not help.
>
> Five positions with 0.1 between them: 5 ÷ 1.4 = **3.6** bets.

The 78 busiest shares here: average correlation 0.42, worth **2.4** independent bets. That is the whole market of chips, software and artificial intelligence in one sentence. After subtracting the common move of each day, the average correlation was zero.

This decides your **size** ([[AC 4.4 Position sizing|Position sizing]]). If you risk 1 % on each of five positions that are 1.5 bets, a bad day does not cost 1 % or 2 %, it costs close to 5 %.

## Step 4: How far, not only how closely

Correlation says how **reliably** two markets move together, not how **far**. For that there is the slope, often called **beta**: by how much does this market move on average when the other moves by 1 %?

$$ \beta = \rho \times \frac{\sigma_\text{this}}{\sigma_\text{other}} $$

> Correlation 0.8, usual day of a chip maker 4 %, of the Nasdaq fund 1.2 %: β = 0.8 × 4 ÷ 1.2 = **2.7**. When the fund falls by 2 %, this share falls by about 5.3 %.

`COMP` shows both: **Moves like** is the correlation, **Per 1 %** the slope.

> [!example] In the app: MSTR COMP BTC QQQ 90D
> The *Show me* button opens the Terminal tab, runs `MSTR COMP BTC QQQ 90D` and outlines the part described here.
>
> Strategy owns bitcoin and little else. Compare it with Bitcoin and with the Nasdaq fund: which of the two explains it better?

> [!question] Practice: Regression beta from correlation and volatility
> In the app this gives a new task with new numbers each time.

## Step 5: Taking the common move out

A share rises by 5 %. Was that the company? Subtract what the market explains:

$$ \text{own move} = r - \beta \times r_\text{market} $$

> The Nasdaq fund rose by 1.5 %, the share has a β of 2.7. Explained: 4.05 %. Own move: 5 − 4.05 = **+0.95 %**.

Nearly everything was the market. This one line is behind a large part of professional trading, because the rest is what your idea was about:

- **You have an opinion on a company, not on the market.** Buy the share and sell β times as much of the fund. If all fall, the fund's gain pays for it. The app tests such pairs in the **Portfolio** window and in [[AC Q8.5 Two legs, one position - spot plus perpetual|Two legs, one position: spot plus perpetual]].
- **You look for something unusual.** 50 chip makers on one day: the one with the largest **own** move has news, and the others just followed.
- **You compare two of the same kind.** If two memory makers usually walk together and one falls behind by three usual own moves, either it has bad news or it is out of line ([[AC Q3.8 Cointegration and pairs|Cointegration and pairs]]). Both happen; only a test says how often each.

> [!example] Exercise: What only this market did
> Write `own_moves(share, market, window)`. Both are arrays of daily returns. For each day `t` from `window` on, estimate β from the `window` days **before** `t` (covariance divided by the market's variance, both with their averages subtracted) and return `share[t] - beta * market[t]`. The first `window` values are `nan`.
>
> Start from:
> ```python
> import numpy as np
>
> def own_moves(share, market, window):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def own_moves(share, market, window):
>     s, m = np.asarray(share, dtype=float), np.asarray(market, dtype=float)
>     out = np.full(len(s), np.nan)
>     for t in range(window, len(s)):
>         a, b = s[t - window:t], m[t - window:t]
>         beta = ((a - a.mean()) * (b - b.mean())).sum() / ((b - b.mean()) ** 2).sum()
>         out[t] = s[t] - beta * m[t]
>     return out
> ```

## Step 6: Links change

In calm times gold, coins and shares each have their own reasons. In a panic everybody sells what can be sold, and correlations jump towards one: exactly when you wanted them low. [[AC Q5.8 When correlations change|When correlations change]] measures this.

Three habits follow:

1. **Look at more than one window.** `CORR` with 7, 30, 90 days and one year. If a pair stands at 0.1 over a year and at 0.7 this week, something new connects them.
2. **Judge your risk by the bad days**, not by the average ones. The stress test `RISK` ([[AC 4.11 Stress tests for your positions|Stress tests for your positions]]) replays them.
3. **Expect the link to end.** A pair trade fails when the reason for the link disappears: a takeover, a new product, a law.

> [!info] Different hours, false independence
> Compare Samsung in Seoul with Nvidia in New York by the closing prices of their exchanges, and they look only loosely linked. The reason is the clock: Seoul closes before New York opens, so Nvidia's move of Tuesday appears in Samsung's on Wednesday. The contracts here trade at the same time, so the daily candles of this app, cut at midnight UTC, compare the same hours for both. Data from elsewhere may not.

## Step 7: From a link to an idea

| Idea | What to check first |
|---|---|
| **B follows A with a delay** | Is the delay real, or do the two only have different opening hours? Is it longer than your order needs? |
| **The gap between two twins closes** | How often did it, how long did it take, and what happened when it did not? |
| **This share is Bitcoin with leverage** | Then compare the cost: funding on one against funding on the other |
| **Gold protects my coins** | Look at the ten worst days of the coin, not at the average |

> [!warning] Careful
> With 760 markets there are almost 290,000 pairs. Thousands of them look wonderful by pure luck. Begin with a **reason** (same industry, same raw material, one owns the other), and only then look at the number ([[AC Q2.7 Multiple testing and data snooping|Multiple testing and data snooping]]).

## Step 8: Work it by hand

1. Eight positions, average correlation 0.5. How many bets is that?
2. Correlation 0.6, usual day of the share 3 %, of the market 1.5 %. What is β? The market falls by 2 %, the share by 1 %. What was the share's own move?
3. You are long 10,000 dollars of a share with β = 1.8 against the Nasdaq fund. How much of the fund must you sell so that a market move hardly touches you?
4. A pair had a correlation of 0.9 for a year. One of the two is bought by a competitor. What happens to your pair trade?

> [!info] Solutions
> 1. 8 ÷ (1 + 7 × 0.5) = 1.8.
> 2. β = 0.6 × 3 ÷ 1.5 = 1.2. Explained −2.4 %, own move −1 − (−2.4) = +1.4 %: a strong day for this company.
> 3. 18,000 dollars.
> 4. The bought one jumps to the offered price and stops moving. The link is gone, and the loss on the wrong side stays.

## Step 9: In short

- Count bets, not positions.
- Correlation: how reliably. Slope: how far. You need both.
- Subtract the market, and you see what the company did itself.
- Links rise in a panic and end without notice.
- With hundreds of thousands of pairs, a good number is no evidence. A reason comes first.

## Check yourself

**1. Six positions with a correlation of 0.8 to each other are worth about how many independent bets?**

- A. 6
- B. 4.8
- C. 1.2

> [!success]- Answer
> **C. 1.2** 6 ÷ (1 + 5 × 0.8) = 1.2.

**2. Two markets have a correlation of 0.95. One moves 1 % on a usual day, the other 5 %. What follows?**

- A. They move by the same percentage
- B. They move at the same time, but one moves about five times as far
- C. One of them must be wrong

> [!success]- Answer
> **B. They move at the same time, but one moves about five times as far** Correlation says nothing about the size. The slope does.

**3. The market rises 1 %, your share with β = 2 rises 1.2 %. How was the share's day?**

- A. Strong: it beat the market
- B. Weak: 2 % was to be expected, so its own move was −0.8 %
- C. Neutral

> [!success]- Answer
> **B. Weak: 2 % was to be expected, so its own move was −0.8 %** 1.2 − 2 × 1 = −0.8.

**4. Why do correlations matter most on the worst days?**

- A. They are easier to measure then
- B. They fall towards zero
- C. They rise, so positions that seemed spread out fall together

> [!success]- Answer
> **C. They rise, so positions that seemed spread out fall together** In a panic everything that can be sold is sold.

**5. You search all pairs of 760 markets for the best link over 30 days and find 0.99. What is the most likely explanation?**

- A. Among almost 290,000 pairs some look perfect by luck, or it is the same thing twice
- B. You found a hidden connection
- C. The two companies will merge

> [!success]- Answer
> **A. Among almost 290,000 pairs some look perfect by luck, or it is the same thing twice** First check whether both follow the same share. Then ask for a reason and test it on later data.

**6. A share in Seoul seems to follow Nvidia with a delay of one day. What is the first thing to check?**

- A. The size of both companies
- B. Whether the two exchanges simply have different opening hours
- C. The exchange rate

> [!success]- Answer
> **B. Whether the two exchanges simply have different opening hours** Seoul closes before New York opens, so the same news arrives a day later in its closing prices.

---

Up: [[Academy Index]] · Previous: [[AC E4.4 Three times a day is not three times a year|Three times a day is not three times a year]] · Next: [[AC E4.6 Funding, dividends and splits in a test|Funding, dividends and splits in a test]]
