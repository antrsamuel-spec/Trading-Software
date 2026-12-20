---
tags: [academy, lesson]
lesson: q-locked-rules
path: quant track
minutes: 55
source: frontend/src/academy/lessons/q8-07-locked-rules.lesson
---

# Q8.7 Locked rules and a counter that cannot forget

> **In plain words:** How to lock a rule with a fingerprint and a time stamp before the first run, a research log that shows when it was changed, a counter that raises the required t-statistic by itself, and collecting your own history of funding and open interest.

Up: [[Academy Index]] · Previous: [[AC Q8.6 A margin and liquidation simulator|A margin and liquidation simulator]] · Next: [[AC E1.1 Layouts, colours and the Academy itself|Layouts, colours and the Academy itself]]

| | |
|---|---|
| Path | Quant 8 · Documented edges · quant track, in order |
| Kind | A tool of this app |
| Time | about 55 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q8.7 · about the Research, Backtest, Optimize and Robustness tabs |
| Demonstrations | 0 on the chart, 3 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC Q7.7 Research design and the research log|Research design and the research log]], [[AC Q8.1 Trend - the oldest documented edge|Trend: the oldest documented edge]], [[AC Q8.2 Carry - being paid to hold|Carry: being paid to hold]] and [[AC Q8.3 Momentum - winners against losers|Momentum: winners against losers]]

> [!abstract]- Words used here
> - **Ask**: A waiting order to sell.
> - **Funding**: A regular payment between buyers and sellers of a perpetual future.
> - **Open interest**: How many contracts are open right now.
> - **Sharpe**: Average daily return divided by how much it jumps around, scaled to a year.
> - **Stop-loss**: An order that closes a losing trade at a set price.
> - **t-statistic**: How large a result is compared with what luck produces.

## What you will learn

1. The step most traders skip
2. Lock the rule
3. A log that shows when it was changed
4. The counter
5. What this app counts for you
6. Your own history
7. Your archive in the app
8. Putting it together
9. Work it by hand
10. Check yourself (6 questions)

## Step 1: The step most traders skip

Lesson [[AC Q7.7 Research design and the research log|Research design and the research log]] showed why the number of tries decides how good a result must be. Most traders never apply it. It is not hard, but the count depends on memory, and memory is generous: "that one was only a quick look".

So take memory out of it. Three small pieces of code do the job:

1. A **lock**: the rule is written down and fingerprinted before the test.
2. A **log** that nobody can tidy up without it showing.
3. A **counter** that reads the log and sets the bar.

## Step 2: Lock the rule

Write the rule as data: every setting, the coins, the period, the costs, and what counts as success. Then compute a **hash**, a short fingerprint. Change one character, and the fingerprint is completely different.

Two people who describe the same rule must get the same fingerprint. So write it in one fixed form first: keys sorted, no spaces.

> [!example] Exercise: A fingerprint for a rule
> Write `fingerprint(rule)`: turn the dictionary into JSON with sorted keys and the separators `(",", ":")`, hash the UTF-8 bytes with SHA-256, and return the first 12 characters of the hexadecimal digest. Then write `same_rule(a, b)`.
>
> Start from:
> ```python
> import hashlib, json
>
> def fingerprint(rule):
>     raise NotImplementedError("Replace this line with your code")
>
> def same_rule(a, b):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import hashlib, json
>
> def fingerprint(rule):
>     text = json.dumps(rule, sort_keys=True, separators=(",", ":"))
>     return hashlib.sha256(text.encode("utf-8")).hexdigest()[:12]
>
> def same_rule(a, b):
>     return fingerprint(a) == fingerprint(b)
> ```

A time stamp from your own computer proves nothing to others, since you could change the clock. To make it count, send the fingerprint somewhere that keeps its own time before you run the test, for example in an e-mail to a friend. The fingerprint does not reveal the rule.

## Step 3: A log that shows when it was changed

Give every row the hash of the row before it. If someone deletes a failed try or rewrites an old one, every later hash stops matching. The same idea holds a blockchain together, and it needs ten lines.

> [!example] Exercise: A research log that notices
> Write `append(log, entry)`: add a row `{"entry": entry, "prev": p, "hash": h}` to the list `log`, where `p` is the hash of the last row (`""` for the first) and `h` is the SHA-256 hex digest of `p` followed by `json.dumps(entry, sort_keys=True)`. Then write `intact(log)`: `True` if every row's `prev` matches the row before, and every hash is right.
>
> Start from:
> ```python
> import hashlib, json
>
> def append(log, entry):
>     raise NotImplementedError("Replace this line with your code")
>
> def intact(log):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import hashlib, json
>
> def _hash(prev, entry):
>     return hashlib.sha256((prev + json.dumps(entry, sort_keys=True)).encode("utf-8")).hexdigest()
>
> def append(log, entry):
>     prev = log[-1]["hash"] if log else ""
>     log.append({"entry": entry, "prev": prev, "hash": _hash(prev, entry)})
>
> def intact(log):
>     prev = ""
>     for row in log:
>         if row["prev"] != prev or row["hash"] != _hash(prev, row["entry"]):
>             return False
>         prev = row["hash"]
>     return True
> ```

Someone who rewrites the **whole** chain from that row on gets a valid log again. That is why you send the newest hash away from time to time, like the fingerprint above.

## Step 4: The counter

Now the bar. Each **different** rule that was tested counts as one try, also the ones you gave up. Running the same rule again on the same data does not count, because it gives the same answer. With $N$ tries the required value is

$$ t_\text{req} = \Phi^{-1}\left(1 - \frac{0.025}{N}\right) $$

| Tries | 1 | 5 | 20 | 100 | 1,000 |
|---|---|---|---|---|---|
| Required $t$ | 1.96 | 2.58 | 3.02 | 3.48 | 4.06 |

The bar rises fast at first and slowly afterwards: ten times as many tries, from 100 to 1,000, add only 0.6. Testing a lot is allowed. Forgetting that you did is not.

> [!example] Exercise: The counter
> Write a class `TrialCounter` with
>
> - `lock(rule)`: store the fingerprint of a rule before its test and return it;
> - `record(rule, t)`: raise `ValueError` if that rule was never locked, otherwise save its t-statistic;
> - `required()`: the required $t$ for the number of **different** rules locked so far (at least 1);
> - `verdict(rule)`: `"passes"` if $|t|$ is at least `required()` **now**, else `"not proven"`.
>
> A locked rule counts from the moment it is locked, even if you never record a result. Use your `fingerprint` idea inside.
>
> Start from:
> ```python
> import hashlib, json
> from statistics import NormalDist
>
> class TrialCounter:
>     def __init__(self):
>         raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import hashlib, json
> from statistics import NormalDist
>
> class TrialCounter:
>     def __init__(self):
>         self.results = {}
>
>     @staticmethod
>     def _key(rule):
>         return hashlib.sha256(json.dumps(rule, sort_keys=True).encode()).hexdigest()[:12]
>
>     def lock(self, rule):
>         self.results.setdefault(self._key(rule), None)
>         return self._key(rule)
>
>     def record(self, rule, t):
>         if self._key(rule) not in self.results:
>             raise ValueError("lock the rule before you test it")
>         self.results[self._key(rule)] = t
>
>     def required(self):
>         return NormalDist().inv_cdf(1 - 0.025 / max(len(self.results), 1))
>
>     def verdict(self, rule):
>         t = self.results.get(self._key(rule))
>         return "passes" if t is not None and abs(t) >= self.required() else "not proven"
> ```

Two honest details:

- **Similar rules count less than one each.** A lookback of 28 and one of 29 days give almost the same result. The formula treats them as separate tries and is too strict. Too strict is the safe side.
- **One counter per question.** Trend on bitcoin and a trade-list signal are different questions. But decide what the question is **before** you start. "A new question" is the usual excuse for setting the counter back to one.

## Step 5: What this app counts for you

The app keeps the three pieces for you in one **research log**, at the bottom of the Robustness tab.

| Piece | In the app |
|---|---|
| Lock | **Lock this rule** in the Backtest tab writes the fingerprint and the time into the log before you run. After a run it tells you how much of the data is newer than the lock |
| Log | Signal lab, Backtest, Optimize, Portfolio and Robustness add a row each time. Every row holds the hash of the one before, and the app checks the chain |
| Counter | Each **different** rule counts once, whichever tab it came from. The sum sets the required $t$ and the deflated Sharpe ratio |

What counts as a different rule: another market, bar size, strategy, setting or risk rule. A longer history or other fees do **not** count, because the rule stays the same. That leaves one gap for your honesty: trying periods until one looks good is also a search.

> [!example] In the app: Backtest tab
> The *Show me* button opens the Backtest tab and outlines the part described here.
>
> **Lock this rule.** Press it before the run. If you then test something else, the result says so.

> [!example] In the app: Backtest tab
> The *Show me* button opens the Backtest tab and outlines the part described here.
>
> **Where you stand.** The number of different rules so far, and the $t$ a result needs now.

> [!example] In the app: Robustness tab
> The *Show me* button opens the Robustness tab and outlines the part described here.
>
> **The research log.** Start a new question here, add what you tried elsewhere, and check that the chain is intact. The newest fingerprint is the one to send away.

Beside a backtest the app shows $t = \text{Sharpe} \times \sqrt{\text{years}}$. A test of 20 days has $\sqrt{0.055} = 0.23$, so even a yearly Sharpe ratio of 4 gives only $t = 0.94$. Short tests prove almost nothing, however good they look.

The log lives in this browser. Whoever controls the browser can delete it or rewrite it as a whole, so it guards you against your memory, not others against you.

## Step 6: Your own history

A test is only as long as its data, and some data disappear. Binance's live statistics for open interest reach back about 30 days; older values come from daily files in its archive, and nobody promises that they will stay. Values you have saved yourself cannot be taken away.

Three rules for your own archive:

1. **Add, never overwrite.** Keep the value as you first saw it. If the source later shows another value for the same time, that is worth knowing.
2. **Save when you knew it**, next to the time it describes (lesson [[AC Q7.8 Data pitfalls|Data pitfalls]]).
3. **Mark gaps.** A missing day stays missing. Never fill it with the neighbour's value.

> [!example] Exercise: Add, never overwrite
> Write `merge(old, new)`: both are dictionaries from a time (a whole number) to a value. Return `(merged, conflicts)`: `merged` has every time from both, with the **old** value where both have one; `conflicts` is the sorted list of times at which the two values differ. Do not change the inputs. Then write `gaps(times, step)`: the sorted list of missing times between the first and the last, for a series that should have one value every `step`.
>
> Start from:
> ```python
> def merge(old, new):
>     raise NotImplementedError("Replace this line with your code")
>
> def gaps(times, step):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> def merge(old, new):
>     conflicts = sorted(t for t in old if t in new and old[t] != new[t])
>     return {**new, **old}, conflicts
>
> def gaps(times, step):
>     have = set(times)
>     return [t for t in range(min(have), max(have), step) if t not in have]
> ```

## Step 7: Your archive in the app

The Terminal function `HIST` follows these three rules for open interest and funding. Type `BTC HIST` and press **Keep the history of BTC**.

- It loads everything Binance's archive still offers: one value of open interest per hour, and every funding payment. For the oldest coins the files begin in September 2020, for others later (Solana: December 2021). The first time takes a few minutes for each coin. Keep the panel open for that: in the background it goes on more slowly.
- After that it adds the newest values whenever the app is open. If you stay away for months, the archive fills the hole, as long as it exists.
- A saved value is never overwritten. If Binance shows another number later, yours stays, and the column **Changed by the source** counts it.
- Missing hours are listed as gaps and never filled.

In Research, Builder and Backtest, rules that use **open interest** on candles of 1 hour or longer then run over up to six years instead of three. They use the value that was known five minutes before the candle closed.

The archive lives in this browser. Press the CSV buttons from time to time to keep a copy that survives a cleaned browser.

## Step 8: Putting it together

**Worked example.** This is how the numbers in the first three lessons of this part were made.

- The rules for trend, momentum and carry were written into the script `scripts/edge_study.py` **before** the first result was computed: lookbacks, number of coins, weights, costs.
- The text of the rules is hashed, and the hash is printed with every result.
- Each rule was run with one setting. With three tries the bar is $\Phi^{-1}(1 - 0.025/3) = 2.39$.

The results are in lessons [[AC Q8.1 Trend - the oldest documented edge|Trend: the oldest documented edge]], [[AC Q8.2 Carry - being paid to hold|Carry: being paid to hold]] and [[AC Q8.3 Momentum - winners against losers|Momentum: winners against losers]], as they came out. Compare each $t$ with 2.39 before you believe it.

## Step 9: Work it by hand

1. You test 5 lookbacks on 4 coins and keep the best pair. How many tries is that?
2. The best of them has $t = 2.7$. The bar for 20 tries is 3.02. What do you write down?
3. You run the same rule again after a month, with one month of new data. Is it a new try?
4. A friend shows you one great backtest. Which single question do you ask?

> [!info] Solutions
> 1. 20.
> 2. "Not proven", with the count. It may go on the list for a test on new data, where it is one single try.
> 3. The rule is the same, but if you keep looking until it passes, every look is another chance (lesson [[AC Q7.7 Research design and the research log|Research design and the research log]], the holdout). Decide in advance when you will look.
> 4. "How many versions did you try before this one?"

## Check yourself

**1. What is the purpose of the fingerprint of a rule?**

- A. It encrypts the rule
- B. It shows later whether the rule was changed after the test
- C. It makes the test faster

> [!success]- Answer
> **B. It shows later whether the rule was changed after the test** Any change to the rule gives another fingerprint.

**2. You locked ten rules and tested only six. How many tries count?**

- A. 6
- B. 10
- C. 1

> [!success]- Answer
> **B. 10** Giving up an idea after a first look is also a decision based on the data. Count from the lock.

**3. Your first rule passed with t = 2.4. Then you test nine others. What about the first result?**

- A. It stays proven
- B. It must now clear the higher bar of 2.81
- C. It is deleted

> [!success]- Answer
> **B. It must now clear the higher bar of 2.81** You are choosing the best of ten now, whatever the order.

**4. You run the same backtest again with 60 instead of 30 days. What does the app's counter do?**

- A. Nothing: it is the same rule
- B. It goes up by one
- C. It starts again

> [!success]- Answer
> **A. Nothing: it is the same rule** Only another market, bar size, strategy, setting or risk rule is another rule.

**5. You did not open the app for two months. What does `HIST` do with the missing open interest?**

- A. It draws a straight line between the two ends
- B. It loads the missing days from Binance's daily files, and lists as gaps what is not there
- C. It starts again from zero

> [!success]- Answer
> **B. It loads the missing days from Binance's daily files, and lists as gaps what is not there** Guessed values in a test would be invented evidence.

**6. The source now shows another open-interest value for last Tuesday than the one you saved. What do you do?**

- A. Overwrite the old one
- B. Keep yours and note the difference
- C. Delete the day

> [!success]- Answer
> **B. Keep yours and note the difference** What you saw first is what a strategy could have known.

---

Up: [[Academy Index]] · Previous: [[AC Q8.6 A margin and liquidation simulator|A margin and liquidation simulator]] · Next: [[AC E1.1 Layouts, colours and the Academy itself|Layouts, colours and the Academy itself]]
