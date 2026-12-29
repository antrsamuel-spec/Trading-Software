---
tags: [academy, lesson]
lesson: world-economy
path: required
minutes: 11
source: frontend/src/academy/lessons/p2-11-world-economy.lesson
---

# 2.11 The world economy on one screen

> **In plain words:** Read key rates, inflation, US figures, yield curves and currencies, and understand why they reach crypto.

Up: [[Academy Index]] · Previous: [[AC 2.10 Know the coin, and compare it|Know the coin, and compare it]] · Next: [[AC 2.12 Options in the terminal|Options in the terminal]]

| | |
|---|---|
| Path | Phase 2 · Reading this app's chart · required, in order |
| Kind | A tool of this app |
| Time | about 11 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 2.11 · about the Terminal tab |
| Demonstrations | 0 on the chart, 1 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 2.8 The terminal's functions|The terminal's functions]]

## What you will learn

1. Why a crypto trader looks at this
2. The key rate: ECON
3. One country: COUN
4. US figures: ECST
5. The yield curve: GC
6. Currencies: FX
7. What came out: ECO RESULTS
8. Check yourself (5 questions)

## Step 1: Why a crypto trader looks at this

Coins have no earnings and pay no interest. What they are worth depends much on how much money looks for a place to go, and what that money earns elsewhere. If a government bond pays 5 % without much risk, fewer people need a risky coin. If it pays 1 %, more do.

So the same few numbers move shares, currencies and coins. You do not have to forecast them. You should know what they are, and when the next one comes.

| You type | What you get |
|---|---|
| `ECON` | All large economies in one table |
| `JAPAN COUN` | One economy on one page |
| `ECST` | The US figures that move markets most |
| `GC` | Yield curves: what governments pay for loans |
| `WIRP` | Where lenders expect the Fed's rate |
| `EUR FX` | Exchange rates |
| `ENRG` | Oil and gas in storage, and the price of oil |
| `GLOB`, `SHIP` | The world with its sea lanes, and the ships in the straits |
| `ECO RESULTS` | What came out on the last big dates |

This lesson gives you the basics. The elective track *Reading the world economy* takes each page apart, starting with [[AC E3.1 Reading a US figure - new, usual, unusual|Reading a US figure: new, usual, unusual]].

## Step 2: The key rate: ECON

A central bank sets one interest rate, the **key rate**. Banks pass it on, so it reaches savings, loans and bonds.

> [!example] In the app: Terminal tab
> The *Show me* button opens the Terminal tab and outlines the part described here.
>
> Type ECON and press Enter. Click a column title to sort, and a line to open the country.

Rates move in small steps. A quarter of a percentage point, written **0.25**, is the usual size; traders also call it 25 basis points.

**Rate − inflation** is the number to look at twice. It shows what is left for a saver after prices have risen:

> Key rate 4.125 %, inflation 3.7 %: 4.125 − 3.7 = about **+0.4 %**. Key rate 1.25 %, inflation 2.1 %: 1.25 − 2.1 = about **−0.9 %**.

In the second country, money in the bank slowly loses its value. People there have a reason to look for something else.

> [!warning] Careful
> The table takes its rates from the Bank for International Settlements, which collects them from the central banks. A new rate arrives there **some days after** the decision. On the day itself, follow the calendar and the news.

## Step 3: One country: COUN

`COUN` draws the key rate and inflation in one chart. Look for the pattern: inflation rises first, and the central bank follows with higher rates, often a year later.

Below are the debts of the government and of households, measured against what the country produces in a year, and the strength of its currency against all its trading partners together. That is fairer than looking at the dollar alone.

The codes are forgiving: `COUN JP`, `COUN JAPAN` and `JPY COUN` open the same page. `25Y` at the end shows 25 years.

## Step 4: US figures: ECST

Ten figures from a handful of US reports. Three of the reports move crypto most often: consumer prices, jobs and producer prices. They come at 8:30 in New York.

| Report | What it says | Why it matters |
|---|---|---|
| **Consumer prices** (CPI) | How much more shops charge than a year ago | Decides most about the next rate step |
| **Core** consumer prices | The same without food and energy | Shows the lasting trend |
| **Jobs report** | New jobs, unemployment, pay | A weak labour market speaks for lower rates |
| **Producer prices** (PPI) | What companies charge | Can hint at later shop prices |
| **Private spending** (PCE) | Prices of all that people buy, measured another way | The Fed's goal of 2 % is meant for this one |
| **Growth** (GDP) | How fast the economy grows | Shows whether high rates begin to hurt |

"Over a year" and "over a month" answer different questions. If prices rose 0.2 % this month, that is a calm month, even if they are still 3.5 % higher than a year ago. The yearly number falls only slowly, because it still contains eleven older months.

> [!info] Why a good number can make prices fall
> Prices react to the **surprise**, not to the number. If everyone expects 3.0 % and 3.1 % comes out, that is bad news, even if it was 3.4 % the month before. What was expected is missing in this app, because such forecasts are sold and not given away. So a result in the table explains a move only in part. Jobs figures are also revised twice: last month's number can change by more than this month's surprise.

## Step 5: The yield curve: GC

A government borrows for one month, two years, ten years, thirty years. The interest for each length, drawn from short to long, is the **yield curve**.

- **Rising** is normal: whoever lends for longer wants more.
- **Falling** ("inverted"): two years pay more than ten. Investors expect lower rates later, often because they expect a weaker economy.

The second chart follows **10 years minus 2 years**. Below zero, the curve is inverted. In the USA most recessions of the last decades came after such a phase, but the time between was anywhere from some months to two years, and not every inversion was followed by one. It is no timing signal.

> Two years pay 4.67 %, ten years 4.84 %. 4.84 − 4.67 = **+0.17**: the curve rises, but only a little.

The table shows how each yield changed over a day, 30 days and a year, in percentage points. `GC BOTH` puts the USA and the euro area side by side. The euro curve comes from a slow server; give it half a minute.

## Step 6: Currencies: FX

`EUR JPY FX` shows how many yen one euro buys. `FX MATRIX` compares eight large currencies with each other.

Coins are priced in dollars. When the dollar gets stronger against everything, a coin's price in dollars often falls, even if nothing happened to the coin. A quick check: did Bitcoin fall, or did the dollar rise?

These are **reference rates**, one per banking day, set by the European Central Bank in the afternoon. They are not live, and you could not trade at them.

## Step 7: What came out: ECO RESULTS

The calendar shows the result of past dates next to the event, with the value before. Click **Results** in `ECO`, or look under **What came out** on the News window. There, **How did prices react?** shows what eight large coins did in the first hour.

"Not in yet" means that the source has no number so far. For a key rate that can take some days.

## Check yourself

**1. The key rate is 3 %, inflation is 4.5 %. What does that mean for savers?**

- A. They earn 3 % more each year
- B. Their money loses about 1.5 % of its value a year
- C. Inflation does not concern savings

> [!success]- Answer
> **B. Their money loses about 1.5 % of its value a year** 3 − 4.5 = −1.5. The balance grows, but buys less.

**2. Two-year bonds pay 4.9 %, ten-year bonds 4.4 %. What is the curve doing?**

- A. It rises, as is normal
- B. It is inverted by 0.5 percentage points
- C. Nothing can be said without the 30-year yield

> [!success]- Answer
> **B. It is inverted by 0.5 percentage points** 4.4 − 4.9 = −0.5. Short loans pay more than long ones.

**3. Inflation fell from 3.4 % to 3.1 %, and Bitcoin dropped at once. What fits best?**

- A. The data are wrong
- B. Bitcoin always falls when inflation falls
- C. Many had probably expected an even lower number

> [!success]- Answer
> **C. Many had probably expected an even lower number** Prices react to the difference from what was expected, not from last month.

**4. A central bank raised its rate an hour ago, but ECON shows the old one. Why?**

- A. The app is broken
- B. The table's source gets new rates some days later
- C. The decision was cancelled

> [!success]- Answer
> **B. The table's source gets new rates some days later** Dates and countdowns are in ECO, quick reports in the news.

**5. The dollar rises against all large currencies, and most coins fall 1 % in dollars. What may have happened?**

- A. The dollar moved, rather than the coins
- B. Every coin had bad news on the same day
- C. The funding rate was paid

> [!success]- Answer
> **A. The dollar moved, rather than the coins** The price has two sides: the coin and the dollar. FX shows the second one.

---

Up: [[Academy Index]] · Previous: [[AC 2.10 Know the coin, and compare it|Know the coin, and compare it]] · Next: [[AC 2.12 Options in the terminal|Options in the terminal]]
