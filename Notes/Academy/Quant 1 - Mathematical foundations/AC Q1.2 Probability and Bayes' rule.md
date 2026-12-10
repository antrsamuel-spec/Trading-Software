---
tags: [academy, lesson]
lesson: q-probability
path: quant track
minutes: 18
source: frontend/src/academy/lessons/q1-02-probability.lesson
---

# Q1.2 Probability and Bayes' rule

> **In plain words:** Events, conditional probability, independence and Bayes' rule, and why most strategy ideas that pass a test are still false.

Up: [[Academy Index]] · Previous: [[AC Q1.1 Returns, compounding and volatility drag|Returns, compounding and volatility drag]] · Next: [[AC Q1.3 Random variables and distributions|Random variables and distributions]]

| | |
|---|---|
| Path | Quant 1 · Mathematical foundations · quant track, in order |
| Kind | General trading knowledge |
| Time | about 18 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q1.2 · about the Research tab |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC Q1.1 Returns, compounding and volatility drag|Returns, compounding and volatility drag]]

> [!abstract]- Words used here
> - **Drawdown**: How far the account has fallen from its highest point.
> - **Edge**: A reason why your trades should earn money on average, after costs.
> - **Stop-loss**: An order that closes a losing trade at a set price.
> - **Volatility**: How much the price moves, in either direction.

## What you will learn

1. The language of probability
2. Conditional probability
3. Independence
4. The law of total probability
5. Bayes' rule
6. Counting streaks
7. Check yourself (5 questions)

## Step 1: The language of probability

A **probability** is a number between 0 and 1 attached to an **event**: something that either happens or does not. "BTC closes the day higher" is an event; so is "the next trade hits its stop".

Three rules are enough to build everything else:

1. $P(A) \ge 0$ for every event $A$.
2. The probability that *something* happens is 1.
3. If $A$ and $B$ cannot both happen, $P(A \text{ or } B) = P(A) + P(B)$.

From these follow the rules you use every day:

$$ P(\text{not } A) = 1 - P(A) \qquad P(A \cup B) = P(A) + P(B) - P(A \cap B) $$

The second one subtracts the overlap, which would otherwise be counted twice. $A \cap B$ means "both", $A \cup B$ means "at least one".

## Step 2: Conditional probability

Probabilities change when you learn something. The probability of $A$ **given** that $B$ happened is

$$ P(A \mid B) = \frac{P(A \cap B)}{P(B)} $$

Read it as: among the cases where $B$ happens, which share also has $A$?

Example. Over 1,000 days, the market fell on 480. On 200 days a large seller showed up early, and on 150 of those days the market fell. Then

$$ P(\text{fall}) = 0.48 \qquad P(\text{fall} \mid \text{seller}) = \frac{150}{200} = 0.75 $$

The seller carries information: the conditional probability is far from the unconditional one. Almost every trading signal is a claim of this form, "$P(\text{up} \mid \text{signal})$ is different from $P(\text{up})$".

## Step 3: Independence

$A$ and $B$ are **independent** if knowing one tells you nothing about the other:

$$ P(A \mid B) = P(A) \quad\Longleftrightarrow\quad P(A \cap B) = P(A)\,P(B) $$

For independent events, probabilities of "all of them" multiply. The chance of five losing trades in a row, each losing with probability 0.5 independently, is $0.5^5 = 3.1\%$. Over a long series of trades, though, such a streak somewhere is almost certain. Short-run chance is not long-run chance.

> [!warning] Careful
> Trades and returns are often **not** independent: losses cluster when volatility rises, and several positions in correlated coins fail together. Multiplying probabilities that are not independent makes disasters look far rarer than they are.

## Step 4: The law of total probability

If the cases $B_1, \dots, B_k$ cover every possibility without overlapping (for example "calm market" and "volatile market"), then

$$ P(A) = \sum_{i=1}^{k} P(A \mid B_i)\,P(B_i) $$

A strategy that wins 60 % in calm markets and 40 % in volatile ones, with volatile markets 30 % of the time, wins $0.6 \times 0.7 + 0.4 \times 0.3 = 54\%$ overall. Its overall win rate hides two very different behaviours.

## Step 5: Bayes' rule

Bayes' rule turns a conditional probability around:

$$ P(A \mid B) = \frac{P(B \mid A)\,P(A)}{P(B)} = \frac{P(B \mid A)\,P(A)}{P(B \mid A)\,P(A) + P(B \mid \text{not } A)\,P(\text{not } A)} $$

It is the most useful formula in strategy research. Suppose:

- only **5 %** of the ideas you test have a real edge (the **prior**);
- your test detects a real edge **70 %** of the time (its **power**);
- it wrongly passes a useless idea **10 %** of the time (its **false-positive rate**).

An idea passes. How likely is it to be real?

$$ P(\text{real} \mid \text{pass}) = \frac{0.70 \times 0.05}{0.70 \times 0.05 + 0.10 \times 0.95} = \frac{0.035}{0.130} \approx 27\% $$

Nearly three out of four ideas that pass are false. The test was decent; the problem is that real edges are rare. This is why lesson [[AC 6.9 The statistics you need|The statistics you need]] demands stricter tests when many ideas are tried, and why lesson [[AC 6.10 Optimizing without fooling yourself|Optimizing without fooling yourself]] insists on fresh data.

> [!tip] Tip
> Raising the prior is as powerful as improving the test. Ideas with a clear reason to work (someone pays you for a service, such as providing liquidity or carrying risk others avoid) start with a higher prior than patterns found by searching.

> [!question] Practice: Is an idea that passed the test real?
> In the app this gives a new task with new numbers each time.

> [!example] Exercise: Bayes' rule for strategy tests
> Write `posterior(prior, power, false_positive)`: the probability that an idea is real, given that it passed the test. Then use it in `rate_needed(prior, power, wanted)`: try the false-positive rates 0.10, 0.05, 0.01 and 0.001 in that order, and return the first for which the posterior reaches `wanted`, or `None` if none does.
>
> Start from:
> ```python
> def posterior(prior, power, false_positive):
>     raise NotImplementedError("Replace this line with your code")
>
> def rate_needed(prior, power, wanted):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> def posterior(prior, power, false_positive):
>     hit = power * prior
>     return hit / (hit + false_positive * (1 - prior))
>
> def rate_needed(prior, power, wanted):
>     for rate in (0.10, 0.05, 0.01, 0.001):
>         if posterior(prior, power, rate) >= wanted:
>             return rate
>     return None
> ```

## Step 6: Counting streaks

Probability questions about sequences (streaks, runs, drawdowns) are where intuition fails most. Computing from data is the honest way to answer them.

> [!example] Exercise: The longest losing streak
> Write `longest_losing_streak(outcomes)`. `outcomes` is a list of trade results (numbers); a result below zero is a loss. Return the length of the longest run of consecutive losses. A list without losses gives 0.
>
> Start from:
> ```python
> def longest_losing_streak(outcomes):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> def longest_losing_streak(outcomes):
>     best = run = 0
>     for x in outcomes:
>         run = run + 1 if x < 0 else 0
>         best = max(best, run)
>     return best
> ```

## Check yourself

**1. P(up) = 0.52. On days with a certain signal, P(up | signal) = 0.52 as well. What does that say?**

- A. The signal and the direction look independent: the signal carries no information about direction
- B. The signal is useful because 0.52 is above 0.5
- C. The signal predicts down days

> [!success]- Answer
> **A. The signal and the direction look independent: the signal carries no information about direction** If conditioning on the signal does not change the probability, the signal tells you nothing about direction.

**2. Each trade loses with probability 0.4, independently. What is the chance that the next three trades all lose?**

- A. 1.2
- B. 0.4
- C. 0.064

> [!success]- Answer
> **C. 0.064** For independent events, multiply: 0.4 × 0.4 × 0.4 = 0.064.

**3. 2 % of tested ideas are real. Your test has 80 % power and a 5 % false-positive rate. Roughly how likely is an idea that passes to be real?**

- A. 80 %
- B. 95 %
- C. About 25 %

> [!success]- Answer
> **C. About 25 %** 0.8 × 0.02 = 0.016; 0.05 × 0.98 = 0.049; 0.016 ÷ 0.065 ≈ 0.25.

**4. Why can multiplying probabilities underestimate the chance of several positions losing at once?**

- A. Because probabilities cannot be multiplied
- B. Because the losses may not be independent: correlated coins often fall together
- C. Because the exchange may be closed

> [!success]- Answer
> **B. Because the losses may not be independent: correlated coins often fall together** The product rule holds only for independent events.

**5. A strategy wins 70 % in trends and 35 % in ranges. Markets trend 40 % of the time. What is its overall win rate?**

- A. 49 %
- B. 52.5 %
- C. 70 %

> [!success]- Answer
> **A. 49 %** 0.7 × 0.4 + 0.35 × 0.6 = 0.28 + 0.21 = 0.49 (law of total probability).

---

Up: [[Academy Index]] · Previous: [[AC Q1.1 Returns, compounding and volatility drag|Returns, compounding and volatility drag]] · Next: [[AC Q1.3 Random variables and distributions|Random variables and distributions]]
