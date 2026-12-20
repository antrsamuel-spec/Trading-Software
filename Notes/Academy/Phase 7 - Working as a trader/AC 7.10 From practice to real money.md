---
tags: [academy, lesson]
lesson: going-live
path: required
minutes: 12
source: frontend/src/academy/lessons/p7-10-going-live.lesson
---

# 7.10 From practice to real money

> **In plain words:** Five gates between an idea and real money, what each must show, and when to go back one step.

Up: [[Academy Index]] · Previous: [[AC 7.9 Taxes - an overview, with Germany as the example|Taxes: an overview, with Germany as the example]] · Next: [[AC 7.11 Your final project|Your final project]]

| | |
|---|---|
| Path | Phase 7 · Working as a trader · required, in order |
| Kind | General trading knowledge |
| Time | about 12 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 7.10 · about the Robustness tab |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 7.7 Your practice plan - from watching to proof|Your practice plan: from watching to proof]], [[AC 7.6 The working day of a trader|The working day of a trader]], [[AC 6.11 Robustness - skill, luck or fragile|Robustness: skill, luck or fragile?]], [[AC 7.8 When the exchange is the risk|When the exchange is the risk]] and [[AC 7.9 Taxes - an overview, with Germany as the example|Taxes: an overview, with Germany as the example]]

> [!abstract]- Words used here
> - **Ask**: A waiting order to sell.
> - **Expectancy**: The average result of one trade after costs.
> - **Drawdown**: How far the account has fallen from its highest point.
> - **DSR**: The chance that a result beats the best of many useless tries.
> - **Edge**: A reason why your trades should earn money on average, after costs.
> - **Funding**: A regular payment between buyers and sellers of a perpetual future.
> - **Liquidation**: The exchange closes a trader's position because the deposit is used up.
> - **R**: The amount you risk on a trade. Winning 2R is winning twice that.
> - **Slippage**: The difference between the price you wanted and the price you got.
> - **Stop-loss**: An order that closes a losing trade at a set price.

## What you will learn

1. Gates, not dates
2. Gate 1: the research
3. Gate 2: the paper month
4. Gate 3: the smallest size
5. Gate 4: planned risk, small
6. Gate 5: normal risk
7. How to judge with numbers
8. Before the first dollar
9. Are you a trader yet?
10. Check yourself (4 questions)

## Step 1: Gates, not dates

You do not go live "in March". You go live when a gate is passed. Many people never should, and finding that out cheaply is a good result.

## Step 2: Gate 1: the research

| Must show | Where |
|---|---|
| Reason written before testing | Notes |
| Not noise, larger than costs | Research |
| At least 100 trades after costs, better 300 | Backtest |
| A wide good area | Optimize |
| DSR of 80 % or more with honest tries | Robustness |
| Still positive at double costs | Robustness |
| Same rules, another coin or period: not clearly worse | Backtest |

One failure means **back**, and the tries go up by one.

## Step 3: Gate 2: the paper month

Follow the setup in real time without money, at least **30 signals**.

- Every signal logged at the time, also the missed ones.
- Compare with a backtest of the same days. At least **90 %** should match in time and direction.
- Real spreads noted at the moment of each signal.

If the match is poor, the rules are not clear, or you are not there when they happen. Both are fixable before money is lost.

## Step 4: Gate 3: the smallest size

Trade the smallest quantity allowed, at least **30 trades**. Forget the profit. Measure:

| | Goal |
|---|---|
| Slippage | Not worse than in the test |
| Rules followed | 95 % |
| Stops placed with the entry | 100 % |
| Sleep | Normal |

Small money already changes how you feel. This gate is about **you**.

## Step 5: Gate 4: planned risk, small

0.25 % per trade for 100 trades. Then compare with the test:

- Drawdown inside the worst 5 % of the reshuffle test?
- Expectancy inside the range the test allows?

Both yes: stay or go to gate 5. One no: back to gate 3 or to research.

## Step 6: Gate 5: normal risk

0.5 % per trade, and every limit in the plan stays. Each step up in risk needs another 100 trades. Each drawdown step sends you **down** one gate.

## Step 7: How to judge with numbers

Test: expectancy +0.12 R, single trades vary by 1.4 R. After 100 live trades the average has an uncertainty of 1.4 ÷ √100 = **0.14 R**.

| Live average | Reading |
|---|---|
| +0.10 R | Fits |
| −0.05 R | Still possible (1.2 uncertainties below) |
| −0.20 R | Unlikely (2.3 below): stop and review |

A useful rule: **stop when the live average is two uncertainties below the test.** Write that number into the plan today.

> [!question] Practice: Larger than luck?
> In the app this gives a new task with new numbers each time.

## Step 8: Before the first dollar

- Are you old enough, and is it allowed where you live?
- Is the exchange allowed to serve you? What protects your money if it fails ([[AC 7.8 When the exchange is the risk|When the exchange is the risk]])?
- Two-step login, withdrawal protection, and a separate email?
- Do you know how gains and losses are **taxed**, and can you export the records ([[AC 7.9 Taxes - an overview, with Germany as the example|Taxes: an overview, with Germany as the example]])?
- Is it money you can lose completely? Never borrowed, never rent.
- Do you know the fees, the funding and the liquidation rules of **this** contract?

These are questions and not advice. Ask a professional where money or law is concerned.

> [!warning] Careful
> Most private traders lose money. Passing all five gates lowers the danger. It does not remove it, because markets change and tests can be lucky.

## Step 9: Are you a trader yet?

You are when all of these are true:

- You can explain in one sentence who pays you and why.
- You know your expectancy **and** its uncertainty.
- You can name your largest loss in R before it happens.
- Ten losses in a row would not change what you do.
- You can say "I have no edge here" and stop.

None of these mentions profit in a month. All of them decide about profit in years.

> [!info] What to do when a setup dies
> Edges fade. Signs: the last 100 trades are far below the expected range, or the reason disappeared, for example because an exchange changed its rules. Retire the setup on the day the rule says so, write down why, and go back to research. Do not "repair" it by adding filters until the past looks good again. That is a new idea and it starts at gate 1.

## Check yourself

**1. 12 paper trades all won. Do you go to gate 3?**

- A. Yes, the result is perfect
- B. No, the gate asks for at least 30 logged signals and a match with the test
- C. Yes, with double size

> [!success]- Answer
> **B. No, the gate asks for at least 30 logged signals and a match with the test** Twelve wins can be luck, and the gate measures more than wins.

**2. What is gate 3 mainly about?**

- A. Earning the first money
- B. Whether you can carry out the rules with real money
- C. Finding better settings

> [!success]- Answer
> **B. Whether you can carry out the rules with real money** Profit at the smallest size says nothing yet.

**3. Test +0.12 R, live −0.20 R over 100 trades, uncertainty 0.14 R. What does the rule say?**

- A. Continue, it is only luck
- B. Stop and review, it is more than two uncertainties below
- C. Add a filter and continue

> [!success]- Answer
> **B. Stop and review, it is more than two uncertainties below** (−0.20 − 0.12) ÷ 0.14 is about −2.3.

**4. A setup stops working and you add three filters until the past looks good. What is that?**

- A. A repair
- B. A new idea that must start again at gate 1
- C. A safer version

> [!success]- Answer
> **B. A new idea that must start again at gate 1** Fitting the past again is a new set of tries.

---

Up: [[Academy Index]] · Previous: [[AC 7.9 Taxes - an overview, with Germany as the example|Taxes: an overview, with Germany as the example]] · Next: [[AC 7.11 Your final project|Your final project]]
