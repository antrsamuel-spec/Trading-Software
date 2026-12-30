---
tags: [academy, lesson]
lesson: daily-multiple
path: optional
minutes: 45
source: frontend/src/academy/lessons/e3-4-daily-multiple.lesson
---

# E4.4 Three times a day is not three times a year

> **In plain words:** Funds such as TSLL, SOXL and SQQQ multiply the move of a single day. See why that turns into something else over weeks, calculate the loss from ups and downs, check it against real pairs, and learn what these funds must trade every evening.

Up: [[Academy Index]] · Previous: [[AC E4.3 Who is strong, and who is gaining|Who is strong, and who is gaining]] · Next: [[AC E4.5 One bet or ten What moves together|One bet or ten? What moves together]]

| | |
|---|---|
| Path | Shares, gold and oil around the clock · optional · highly relevant |
| Kind | General trading knowledge |
| Time | about 45 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson E4.4 · about the Terminal and Backtest window tabs |
| Demonstrations | 0 on the chart, 2 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC E4.1 A contract that never closes on a market that does|A contract that never closes on a market that does]], [[AC Q1.1 Returns, compounding and volatility drag|Returns, compounding and volatility drag]] and [[AC 5.3 ATR and Bollinger Bands|ATR and Bollinger Bands]]

> [!abstract]- Words used here
> - **Leverage**: Position size divided by the deposit for it.
> - **Funding**: A regular payment between buyers and sellers of a perpetual future.
> - **R**: The amount you risk on a trade. Winning 2R is winning twice that.

## What you will learn

1. The promise, word for word
2. Up five, down five
3. The formula
4. Real pairs
5. When leverage helps
6. What the fund must do every evening
7. A contract on a leveraged fund
8. "Then I simply sell both"
9. Work it by hand
10. In short
11. Check yourself (6 questions)

## Step 1: The promise, word for word

About 25 of the contracts here follow **leveraged funds**. Their names say what they multiply:

| Fund | Follows | Times |
|---|---|---|
| **TSLL** | Tesla | 2 |
| **NVDL**, **NVD** | Nvidia | 2 and −2 |
| **SOXL**, **SOXS** | US chip makers | 3 and −3 |
| **TQQQ**, **SQQQ** | The 100 largest companies of the Nasdaq | 3 and −3 |
| **MSTU** | Strategy, which owns bitcoin | 2 |

The promise is: "two times the move of **one day**". Not of a week, not of a year. The three words "of one day" cost people a lot of money, so this lesson takes them apart.

## Step 2: Up five, down five

A share rises by 5 % and falls by 5 % the next day:

> 1.05 × 0.95 = 0.9975. The share lost **0.25 %**.

A fund with three times the move makes +15 % and −15 %:

> 1.15 × 0.85 = 0.9775. The fund lost **2.25 %**, which is not 3 but **9** times as much.

In general, one day up and one day down by $r$ leaves $1 - L^2r^2$ for a fund with multiple $L$. The loss grows with the **square** of the multiple.

![[fig-daily-multiple.svg]]
*Figure: Five days up, five down, always 5 %. The share ends 1.2 % lower, the double 4.9 %, the triple 10.8 %.*

> [!question] Practice: Up and down again with a multiple
> In the app this gives a new task with new numbers each time.

Nobody cheated. The fund did what it promised on each of the ten days. The loss comes from multiplying: after a fall, the next rise starts from less, and with leverage it is much less.

## Step 3: The formula

Over many days the result depends on two things: how far the share went in total, and how much it shook on the way. If $R$ is the share's total move, $\sigma$ its usual day and $T$ the number of days:

$$ 1 + R_\text{fund} \approx (1 + R)^{L} \times e^{-\frac{L^2 - L}{2}\,\sigma^2 T} $$

The first part is the reward for the direction, and it is even better than the plain multiple: it compounds. The second part is the price for shaking. It is always a loss.

| Multiple $L$ | $(L^2 - L)/2$ | Left after a year, usual day 2 % / 4 % |
|---|---|---|
| 2 | 1 | 90 % / 67 % |
| 3 | 3 | 74 % / 30 % |
| −1 | 1 | 90 % / 67 % |
| −2 | 3 | 74 % / 30 % |
| −3 | 6 | 55 % / 9 % |

The last column is for a share that ended the year exactly where it began. Read the last lines twice. A fund **against** the market loses far more to shaking than one with it: −1 times costs as much as 2 times, −2 times as much as 3 times.

> [!info] Where the formula comes from
> In logarithms a day's move of the fund is $\ln(1 + Lr) \approx Lr - \tfrac{1}{2}L^2r^2$, and the share's own is $\ln(1+r) \approx r - \tfrac{1}{2}r^2$. So $\ln(1+Lr) \approx L\ln(1+r) - \tfrac{1}{2}(L^2 - L)\,r^2$. Add up all days: the sum of $r^2$ is $\sigma^2 T$, and you have the formula. It is an approximation; with single days of 20 % it becomes rough. Fees, funding and interest come on top.

## Step 4: Real pairs

Closing prices of the contracts themselves, from the first common day to 24 December 2026:

| Fund | Follows | Since | It moved | Times | Formula | **The fund** |
|---|---|---|---|---|---|---|
| NVDL | Nvidia | 2 September | −36.7 % | −73.4 % | −66.4 % | **−67.3 %** |
| TSLL | Tesla | 2 September | +10.3 % | +20.6 % | +11.3 % | **+5.8 %** |
| MUU | Micron | 16 July | −10.9 % | −21.8 % | −43.6 % | **−51.1 %** |
| TQQQ | Nasdaq fund | 29 June | −5.9 % | −17.7 % | −25.1 % | **−29.4 %** |
| SQQQ | Nasdaq fund | 29 June | −5.9 % | +17.7 % | −3.0 % | **−0.2 %** |
| SKDD | SK hynix, −2 | 25 August | −21.9 % | +43.9 % | −23.6 % | **−30.1 %** |
| SOXL | Chip fund, 3 | 18 November | −0.1 % | −0.4 % | −19.5 % | **−21.5 %** |
| SOXS | Chip fund, −3 | 18 November | −0.1 % | +0.4 % | −34.3 % | **−36.8 %** |

"Times" is the plain multiple of the share's total move, "formula" the line above with the shaking that really happened.

Three lines deserve a second look.

- **SOXL and SOXS.** In 26 trading days the chip makers went nowhere, with a usual day of 5.5 %. Both funds lost: the one with them a fifth, the one against them more than a third.
- **SKDD.** SK hynix fell by 22 %, and the fund that bets on its fall lost **30 %**. Right about the direction, and still a loss.
- **NVDL.** Nvidia fell steadily. Twice −36.7 % would be −73 %; the fund lost less, because in a straight move compounding helps.

The formula comes within a few points. The rest are very large single days, the funds' fees, and that the contract is not exactly the fund. Measured day by day, the slope of these funds on what they follow was between 1.98 and 2.01 for the doubles, and 3.0 for the triples: the promise of **one day** is kept.

> [!example] In the app: TSLA COMP TSLL 90D
> The *Show me* button opens the Terminal tab, runs `TSLA COMP TSLL 90D` and outlines the part described here.
>
> **COMP** draws a share and its fund from the same start. The last column, "Per 1 %", shows how far the fund went on a day on which the share moved by 1 %: close to the promise of 2.

> [!example] In the app: TSLL DES
> The *Show me* button opens the Terminal tab, runs `TSLL DES` and outlines the part described here.
>
> **DES** names what a leveraged fund follows and how many times, with the same warning in one sentence.

## Step 5: When leverage helps

The same formula shows when the fund does **better** than its multiple: when the share goes straight in one direction.

> A share rises by 1 % on each of 20 days: 1.01²⁰ = +22.0 %. A double makes 2 % a day: 1.02²⁰ = +48.6 %, more than 2 × 22.0 = 44.0 %.

So a leveraged fund is a bet on **direction and calm**. It suits a trend of days. It punishes waiting. "I will hold it until the price comes back" is the most expensive sentence in this lesson:

> A share falls by 20 % and then rises back to where it was, in 40 days with a usual day of 4 %. The share: 0 %. The double: $e^{-1 \times 0.0016 \times 40}$ = **−6.2 %**. The triple: **−17.5 %**.

## Step 6: What the fund must do every evening

A fund with 100 million dollars and three times the exposure holds shares or contracts worth 300 million. The market rises by 4 %:

- The fund is now worth 100 + 12 = 112 million. Tomorrow it needs 3 × 112 = **336** million of exposure.
- It has 300 × 1.04 = **312** million.
- So it must **buy 24 million before the close**, after a rise.

$$ \text{trade} = L\,(L - 1) \times \text{fund} \times r $$

For $L = 3$ that is six times the fund times the move. Now an inverse fund with $L = -3$: $(-3) \times (-4) = 12$ times, and again a **purchase** after a rise. Both kinds push the same way: with the day's move, in the last minutes, however large the price.

> [!example] Exercise: What must be traded before the close
> Write `evening_trades(funds, r)`. `funds` is a list of `(size, multiple)`: the size at the start of the day in million dollars. `r` is the day's move of what they all follow. Return the sum of all their trades before the close: plus for buying, minus for selling.
>
> Start from:
> ```python
> def evening_trades(funds, r):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> def evening_trades(funds, r):
>     total = 0.0
>     for size, multiple in funds:
>         needs = multiple * size * (1 + multiple * r)
>         has = multiple * size * (1 + r)
>         total += needs - has
>     return total
> ```

Cheng and Madhavan (Journal of Investment Management, 2009) described this, and Tuzun (US Federal Reserve, 2013) estimated that a 1 % rise of the broad US market made these funds buy more than a billion dollars worth of shares. On calm days it disappears in the usual trade of the last half hour. On wild days, and in a single share with a large fund on it, it can be a good part of it.

> [!tip] Tip
> An idea to test, not a rule to trust: on days on which a share has moved far by 15:30 in New York, does it go on moving in the same direction until the close? In the Builder, group **Home exchange**, the outputs **until close** and **since close** describe exactly that. Compare shares with a leveraged fund on them (Tesla, Nvidia, Micron) with shares without one.

## Step 7: A contract on a leveraged fund

The contract adds its own leverage. Five times on SQQQ is five times minus three: **−15 times** the Nasdaq, for one day.

> The Nasdaq fund rises by 2 %. SQQQ falls by about 6 %. With five times leverage that is **−30 %** of your deposit, in one ordinary day.

Funding is paid on the full size, and few trade these contracts at night ([[AC E4.1 A contract that never closes on a market that does|A contract that never closes on a market that does]]). Their price can then stand far from three times anything.

## Step 8: "Then I simply sell both"

If TQQQ and SQQQ both melt away, why not sell both and wait? It is a well-known idea, and this is what it really is:

1. In a **sideways** market both shrink, and you earn from both.
2. In a **trend** the one that wins grows without limit, and your loss on it with it. The winning side becomes larger every day while the losing side becomes smaller, so your balance is gone after a week.
3. You must **rebalance**, which means buying after rises: you become the fund's mirror and pay its costs.
4. Funding, fees and a margin call in the wrong week come on top.

In the language of [[AC Q4.6 The Greeks|The Greeks]] it is a bet **against** large moves, like selling options: many small gains and now and then a very large loss. The expected gain is the shaking you sell; whether it is paid well enough is exactly the question that a test over calm **and** wild times must answer.

> [!example] Exercise: Sell both, once with calm and once with a trend
> Write `short_both(returns, multiple)`: you sell 1 dollar of the fund with `+multiple` and 1 dollar of the fund with `-multiple` on the first day and do nothing until the end. Return your profit in dollars (without costs). Each fund's value is multiplied by `1 + L*r` on every day.
>
> Start from:
> ```python
> import numpy as np
>
> def short_both(returns, multiple):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def short_both(returns, multiple):
>     r = np.asarray(returns, dtype=float)
>     up = np.prod(1 + multiple * r)
>     down = np.prod(1 - multiple * r)
>     return float(2 - up - down)
> ```

## Step 9: Work it by hand

1. A share falls by 10 % and rises by 10 % the next day. What do the share, a double and a triple make?
2. A double and an inverse single (−1) on a share with a usual day of 3 %, over 100 days in which the share ends where it began. What is left of each?
3. A fund of 2 billion dollars with two times Tesla. Tesla falls by 5 %. What must it trade before the close?
4. TSLL stands 30 % lower than three months ago, Tesla 10 % lower. A friend says that the fund is broken. Is it?

> [!info] Solutions
> 1. Share: 0.9 × 1.1 = −1 %. Double: 0.8 × 1.2 = −4 %. Triple: 0.7 × 1.3 = −9 %.
> 2. Both have $(L^2 - L)/2 = 1$: $e^{-0.0009 \times 100}$ = 0.914, so 8.6 % is lost.
> 3. 2 × 1 × 2 billion × (−5 %) = −200 million: it must sell.
> 4. No. (0.9)² = 0.81, so −19 % from the direction alone, and the rest is shaking: $e^{-\sigma^2 T}$ with a usual day of 4.8 % over 63 sessions is 0.865. Together 0.70.

## Step 10: In short

- A leveraged fund multiplies one day. Over many days the shaking is subtracted, with the square of the multiple.
- Inverse funds suffer most: −1 costs like 2, −2 like 3.
- In a straight trend the fund does better than its multiple, in a sideways market much worse.
- Every evening these funds must trade in the direction of the day.
- Selling both sides is a bet against large moves, not a gift.

## Check yourself

**1. A share makes +8 % and −8 %. What does a double make?**

- A. 0 %
- B. −1.28 %
- C. −2.56 %

> [!success]- Answer
> **C. −2.56 %** 1.16 × 0.84 = 0.9744. The share itself loses 0.64 %, the double four times that.

**2. After a year a share stands exactly where it began. Where does a fund with −2 times stand?**

- A. Where it began
- B. Lower, like a fund with 3 times
- C. Higher, because it bets on falling prices

> [!success]- Answer
> **B. Lower, like a fund with 3 times** The loss from shaking has the factor (L² − L)/2, which is 3 for both.

**3. The market rises by 3 %. What does a fund with −2 times do before the close?**

- A. It sells
- B. It buys
- C. Nothing

> [!success]- Answer
> **B. It buys** L × (L − 1) = −2 × −3 = +6: it must buy back, 6 times its size times 3 %.

**4. When does a double do better than twice the share?**

- A. When the share moves in one direction day after day
- B. When the share goes up and down a lot
- C. Never

> [!success]- Answer
> **A. When the share moves in one direction day after day** Compounding adds to a steady trend. Shaking takes away.

**5. You buy a contract on SOXS with four times leverage. Chip makers rise by 2 % on one day. What happens to your deposit?**

- A. −8 %
- B. −6 %
- C. About −24 %

> [!success]- Answer
> **C. About −24 %** SOXS loses about 3 × 2 = 6 %, four times that is 24 %.

**6. Someone shows that selling both TQQQ and SQQQ earned money in each of the last eight months. What is missing?**

- A. The dividend
- B. The month with a strong trend, in which one side grows without limit
- C. The tick size

> [!success]- Answer
> **B. The month with a strong trend, in which one side grows without limit** Such a bet wins often and little, and loses rarely and much. Eight quiet months do not show the second part.

---

Up: [[Academy Index]] · Previous: [[AC E4.3 Who is strong, and who is gaining|Who is strong, and who is gaining]] · Next: [[AC E4.5 One bet or ten What moves together|One bet or ten? What moves together]]
