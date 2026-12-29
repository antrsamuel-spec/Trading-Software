---
tags: [academy, lesson]
lesson: q-returns
path: quant track
minutes: 48
source: frontend/src/academy/lessons/q1-01-returns.lesson
---

# Q1.1 Returns, compounding and volatility drag

> **In plain words:** Simple and log returns, why losses hurt more than gains help, the difference between average and compound growth, and how to annualise.

Up: [[Academy Index]] · Previous: [[AC 7.11 Your final project|Your final project]] · Next: [[AC Q1.2 Probability and Bayes' rule|Probability and Bayes' rule]]

| | |
|---|---|
| Path | Quant 1 · Mathematical foundations · quant track, in order |
| Kind | General trading knowledge |
| Time | about 48 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q1.1 · about the Chart window tab |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

> [!abstract]- Words used here
> - **Volatility**: How much the price moves, in either direction.

## What you will learn

1. Two ways to measure a return
2. Why log returns add up
3. Losses hurt more than gains help
4. Average return is not growth
5. Continuous compounding and the number e
6. Annualising
7. In Python
8. Putting it together
9. Work it by hand
10. Check yourself (5 questions)

## Step 1: Two ways to measure a return

A price moves from $P_0$ to $P_1$. The **simple return** is the change as a share of the start:

$$ R = \frac{P_1 - P_0}{P_0} = \frac{P_1}{P_0} - 1 $$

The **log return** is the natural logarithm of the price ratio:

$$ r = \ln\frac{P_1}{P_0} = \ln(1 + R) $$

For small moves the two are almost equal: a 1 % simple return is a 0.995 % log return. For large moves they differ a lot: +100 % is a log return of 0.693, and −50 % is −0.693.

| Price path | Simple return | Log return |
|---|---|---|
| 100 → 101 | +1.00 % | +0.995 % |
| 100 → 200 | +100 % | +0.693 |
| 100 → 50 | −50 % | −0.693 |

Both are correct. They answer different questions, and quant work uses each where it fits.

## Step 2: Why log returns add up

Over several periods, simple returns **multiply**:

$$ 1 + R_{0\to T} = (1 + R_1)(1 + R_2)\cdots(1 + R_T) $$

Log returns **add**, because the logarithm turns products into sums:

$$ r_{0\to T} = r_1 + r_2 + \cdots + r_T $$

This is why most statistics on returns (averages over time, volatility, the models of later lessons) use log returns: sums are much easier to analyse than products. The sum of many small random pieces is also what the central limit theorem (lesson [[AC Q1.5 The laws of averages and the standard error|The laws of averages and the standard error]]) talks about.

Simple returns have their own advantage: a **portfolio's** simple return is the weighted average of its assets' simple returns. Log returns do not average across assets. Rule of thumb: log returns across time, simple returns across assets.

> [!question] Practice: Log return from two prices
> In the app this gives a new task with new numbers each time.

## Step 3: Losses hurt more than gains help

A fall of 50 % needs a rise of 100 % to get back. In general, after a loss $L$ you need a gain of

$$ G = \frac{1}{1 - L} - 1 $$

| Loss | Gain needed to recover |
|---|---|
| 10 % | 11.1 % |
| 25 % | 33.3 % |
| 50 % | 100 % |
| 80 % | 400 % |

This asymmetry is not a psychological effect. It is arithmetic, and it is the root of the next idea.

## Step 4: Average return is not growth

Take an asset that rises 50 % or falls 40 % with equal chance each year. The **arithmetic mean** of its returns is $(50 - 40)/2 = +5\%$. It looks like a good investment.

Now hold it for two years with one up year and one down year: $1.5 \times 0.6 = 0.90$. You lost 10 %. The **geometric mean**, the growth rate you actually get, is

$$ g = \left(\prod_{t=1}^{T} (1 + R_t)\right)^{1/T} - 1 = \sqrt{0.9} - 1 \approx -5.1\% $$

The gap between the two is called **volatility drag**. For returns with mean $\mu$ and standard deviation $\sigma$, a good approximation is

$$ g \approx \mu - \tfrac{1}{2}\sigma^2 $$

Here $\mu = 0.05$, $\sigma = 0.45$, so $g \approx 0.05 - 0.101 = -5.1\%$. The approximation comes from the Taylor series $\ln(1+R) \approx R - R^2/2$, which you will meet in lesson [[AC Q1.6 Calculus for finance|Calculus for finance]].

> [!warning] Careful
> A strategy with a positive average trade can still lose money if its results swing widely and you reinvest everything. Volatility costs growth. This is one reason position size matters so much (lesson [[AC Q1.7 Optimisation and the Kelly criterion|Optimisation and the Kelly criterion]]).

> [!question] Practice: Compound growth of a sequence of returns
> In the app this gives a new task with new numbers each time.

## Step 5: Continuous compounding and the number e

If an interest rate $r$ is paid $n$ times a year, one unit grows to $(1 + r/n)^n$ in a year. As $n$ grows without limit, this approaches

$$ \lim_{n\to\infty}\left(1 + \frac{r}{n}\right)^n = e^{r} $$

So $e^{rT}$ is growth at the continuously compounded rate $r$ for $T$ years, and a log return is exactly a continuously compounded return: $P_T = P_0\, e^{r_{0\to T}}$. Option pricing (Quant 4) is written entirely in this language.

## Step 6: Annualising

Crypto trades every day, so a year has **365** daily returns (stock markets use about 252 trading days).

- **Mean log return** scales with time: $\mu_{\text{year}} = 365\,\mu_{\text{day}}$.
- **Volatility** scales with the square root of time: $\sigma_{\text{year}} = \sqrt{365}\,\sigma_{\text{day}}$.

The square root holds if daily returns are independent with the same variance, because variances of independent pieces add: $\operatorname{Var}(r_1 + \dots + r_{365}) = 365\,\sigma^2_{\text{day}}$. A daily volatility of 3 % is about $3\% \times 19.1 = 57\%$ a year.

> [!info] When the square-root rule fails
> Returns are not quite independent. Volatility comes in clusters (calm weeks, then wild ones), and some markets show short-term trends or reversals. With positive autocorrelation, volatility over long horizons is larger than $\sqrt{T}$ suggests; with negative autocorrelation it is smaller. Quant 3 measures this. For now, treat annualised volatility as a convention for comparing numbers, not as a promise about next year.

## Step 7: In Python

numpy works on whole arrays at once. If `prices` is an array, `prices[1:] / prices[:-1]` divides each price by the one before it, and `np.log` takes logarithms element by element.

> [!example] Exercise: Log returns from prices
> Write `log_returns(prices)`. It takes a list or array of prices and returns a numpy array of log returns, one shorter than the input. Then write `total_return(prices)`: the simple return from the first to the last price, computed **from the log returns** (sum them, then turn the sum back into a simple return with `np.exp`).
>
> Start from:
> ```python
> import numpy as np
>
> def log_returns(prices):
>     prices = np.asarray(prices, dtype=float)
>     raise NotImplementedError("Replace this line with your code")
>
> def total_return(prices):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def log_returns(prices):
>     prices = np.asarray(prices, dtype=float)
>     return np.log(prices[1:] / prices[:-1])
>
> def total_return(prices):
>     return float(np.exp(log_returns(prices).sum()) - 1)
> ```

> [!example] Exercise: Annualised volatility and drag
> Write `annual_vol(daily_returns)`: the sample standard deviation of daily returns (use `ddof=1`) times the square root of 365. Then write `drag_growth(mu, sigma)`: the approximate compound growth rate $\mu - \sigma^2/2$.
>
> Start from:
> ```python
> import numpy as np
>
> def annual_vol(daily_returns):
>     raise NotImplementedError("Replace this line with your code")
>
> def drag_growth(mu, sigma):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def annual_vol(daily_returns):
>     return float(np.std(daily_returns, ddof=1) * np.sqrt(365))
>
> def drag_growth(mu, sigma):
>     return mu - sigma ** 2 / 2
> ```

## Step 8: Putting it together

**Worked example.** A coin goes from 100 to 150, then back down to 75.

- Simple returns: $+50\%$ and $-50\%$. Their average is $0\%$, yet the price fell by a quarter.
- Log returns: $\ln 1.5 = 0.405$ and $\ln 0.5 = -0.693$. Their **sum**, $-0.288$, is the log return of the whole period, and $e^{-0.288} = 0.75$ recovers the 25 % loss exactly.
- The compound (geometric) growth per period is $\sqrt{1.5 \times 0.5} - 1 = -13.4\%$, far below the arithmetic average of 0 %.

This is the whole lesson in one example: simple returns average misleadingly, log returns add, and compound growth is what your account experiences.

> [!example] Exercise: Recovery and compound growth
> Write `gain_to_recover(loss)`: the gain needed to get back to the start after a loss given as a fraction (0.5 means 50 %), $\text{loss}/(1-\text{loss})$. Then write `compound_growth(returns)`: the geometric average return per period of a list of simple returns, $\left(\prod(1+r_i)\right)^{1/n} - 1$.
>
> Start from:
> ```python
> import numpy as np
>
> def gain_to_recover(loss):
>     raise NotImplementedError("Replace this line with your code")
>
> def compound_growth(returns):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def gain_to_recover(loss):
>     return loss / (1 - loss)
>
> def compound_growth(returns):
>     r = np.asarray(returns, dtype=float)
>     return float(np.prod(1 + r) ** (1 / len(r)) - 1)
> ```

## Step 9: Work it by hand

1. A price rises from 80 to 100. What are the simple and the log return?
2. Starting at 100, returns are +10 %, −10 %, +10 %, −10 %. What is the final value? What is the average return?
3. Daily volatility is 3 %. What is the annualised volatility for a market that trades every day?
4. Returns have an arithmetic mean of 20 % a year and volatility of 50 %. Roughly what is the compound growth rate?

> [!info] Solutions
> 1. Simple: $100/80 - 1 = 25\%$. Log: $\ln 1.25 = 0.223$.
> 2. $100 \times 1.1 \times 0.9 \times 1.1 \times 0.9 = 98.01$. The average return is 0 %, the result a loss of about 2 %: volatility drag.
> 3. $3\% \times \sqrt{365} = 57.3\%$.
> 4. $\mu - \sigma^2/2 = 20\% - 12.5\% = 7.5\%$.

## Check yourself

**1. A price goes from 200 to 150. What is the log return?**

- A. −0.25
- B. ln(150/200) ≈ −0.288
- C. −0.333

> [!success]- Answer
> **B. ln(150/200) ≈ −0.288** The simple return is −25 %; the log return is ln(0.75) ≈ −0.288.

**2. Daily log returns over a week are +0.02, −0.01, +0.03, −0.02, +0.01, 0, +0.01. What is the weekly log return?**

- A. +0.04
- B. The product of the seven numbers
- C. +0.04 divided by 7

> [!success]- Answer
> **A. +0.04** Log returns over time add up: the sum is 0.04.

**3. An asset gains 60 % or loses 50 % with equal chance each year. Over many years, what happens to money fully invested in it?**

- A. It grows about 5 % a year, the average return
- B. It shrinks: 1.6 × 0.5 = 0.8 every two years
- C. It stays the same on average

> [!success]- Answer
> **B. It shrinks: 1.6 × 0.5 = 0.8 every two years** The arithmetic mean is +5 %, but the compound growth is √0.8 − 1 ≈ −10.6 % a year. Volatility drag beats the positive average.

**4. Daily volatility is 2 %. Assuming independent days, what is the annualised volatility for a crypto market?**

- A. 730 %
- B. 2 % × 252
- C. About 38 % (2 % × √365)

> [!success]- Answer
> **C. About 38 % (2 % × √365)** Volatility scales with the square root of time: √365 ≈ 19.1.

**5. Which return should you average across assets to get a portfolio's return for one period?**

- A. Simple returns, weighted by the portfolio weights
- B. Log returns, weighted by the portfolio weights
- C. Either, they give the same answer

> [!success]- Answer
> **A. Simple returns, weighted by the portfolio weights** A portfolio's simple return is the weighted average of its assets' simple returns. Log returns add across time, not across assets.

---

Up: [[Academy Index]] · Previous: [[AC 7.11 Your final project|Your final project]] · Next: [[AC Q1.2 Probability and Bayes' rule|Probability and Bayes' rule]]
