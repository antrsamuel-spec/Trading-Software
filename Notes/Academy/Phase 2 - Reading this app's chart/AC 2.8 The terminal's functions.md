---
tags: [academy, lesson]
lesson: terminal-functions
path: required
minutes: 9
source: frontend/src/academy/lessons/p2-8-terminal-functions.lesson
---

# 2.8 The terminal's functions

> **In plain words:** What each function shows, how to read its numbers, and what they cannot tell you.

Up: [[Academy Index]] · Previous: [[AC 2.7 The terminal and its command line|The terminal and its command line]] · Next: [[AC 2.9 The whole market at a glance|The whole market at a glance]]

| | |
|---|---|
| Path | Phase 2 · Reading this app's chart · required, in order |
| Kind | A tool of this app |
| Time | about 9 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 2.8 · about the Terminal tab |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 2.7 The terminal and its command line|The terminal and its command line]]

## What you will learn

1. Markets: W and MOST
2. One market: DES
3. History: HP, FUND and OI
4. Trading activity: QR and MDM
5. News, dates and alarms
6. Is it live?
7. Check yourself (4 questions)

## Step 1: Markets: W and MOST

**W** is your watchlist; you can keep several ([[AC 2.9 The whole market at a glance|The whole market at a glance]]). The last price moves with every trade and lights up green when it rises and red when it falls. Type a coin to add it; click a column title to sort.

| Column | What it means |
|---|---|
| **Last** | Price of the newest trade |
| **24 h** | Change against the price 24 hours ago |
| **Range** | Where the price is between the lowest and highest price of 24 hours: left is the low, right is the high |
| **Volume** | Value traded in 24 hours, in dollars |
| **Funding** | The next payment between longs and shorts. Above zero, longs pay |

**MOST** ranks every perpetual on the exchange by gain, loss, volume or funding: `MOST DOWN`, `MOST VOL`, `MOST FUND`. Add a class or a sector to rank only that part: `MOST UP STOCKS`, `MOST UP AI`. The order is refreshed every 3 seconds, the prices at once.

> [!warning] Careful
> The biggest movers are often tiny markets, where a little money moves the price a lot and getting out is expensive. That is why MOST starts with a smallest volume of 10 million dollars. A coin at the top of the list has **already** moved; the list says nothing about what comes next.

## Step 2: One market: DES

`BTC DES` puts one market on one page.

- **Bid and ask**: the best prices at which someone is ready to buy and to sell, with the amount. The gap between them is the spread, a cost you pay when you are in a hurry.
- **Mark price**: the fair price the exchange uses to decide about liquidations. **Index price**: the average of several spot markets. The **premium** is the difference between the two.
- **Next funding** and the time until it is paid.
- **Open interest**: the value of all open contracts.
- **Performance** and **The coin**: changes over up to a year, and how many coins exist. [[AC 2.10 Know the coin, and compare it|Know the coin, and compare it]] explains them, and the functions COMP and CORR, which compare coins.

The numbered list at the bottom opens the other functions for the same market. Type `1` and press Enter for the chart.

## Step 3: History: HP, FUND and OI

**HP** lists finished candles as a table. `BTC HP 1H` shows hours. Unfinished candles are left out, so no row changes later. The **⤓** in the title bar writes the rows into a file for a spreadsheet, with unrounded prices and times in UTC. Every panel has it ([[AC 4.12 Notes, files and a copy of everything|Notes, files and a copy of everything]]).

**FUND** shows past funding payments and the premium they come from. The line "As a yearly rate" is the average payment multiplied by the number of payments in a year:

> An average of +0.0100 % with three payments a day gives 0.01 % × 3 × 365 = about 11 % a year.

A long position held for a year would have paid that on its full size, not on your deposit. Funding changes all the time, so this describes the past and does not forecast.

**OI** shows how open interest developed, who is long, and whether buyers or sellers were in a hurry ([[AC 2.10 Know the coin, and compare it|Know the coin, and compare it]]).

Binance shows only about 30 days of open interest. **HIST** keeps years of it on your computer, together with the funding payments ([[AC Q8.7 Locked rules and a counter that cannot forget|Locked rules and a counter that cannot forget]]).

| Price | Open interest | Often read as |
|---|---|---|
| Rises | Rises | New positions are being opened while the price rises |
| Rises | Falls | Shorts are closing, which is buying too |
| Falls | Rises | New positions are being opened while the price falls |
| Falls | Falls | Longs are closing or being liquidated |

> [!info] Why this table is only a first guess
> Every contract has a buyer and a seller, so rising open interest never means "more buyers". The table assumes that the side in a hurry sets the direction, which you can only check with the trade list or a footprint ([[AC 3.8 Reading a footprint chart|Reading a footprint chart]]). The share of long accounts counts accounts, not money: a thousand small longs can stand against one very large short.

## Step 4: Trading activity: QR and MDM

**QR** lists every trade as it happens. "Bought" means that the buyer was in a hurry and took the ask price. `BTC QR 100000` keeps only trades from 100,000 dollars. The bar at the top compares bought with sold volume over the last minute.

**MDM** shows the orderbook with the trade list. [[AC 3.5 Reading the orderbook like a professional|Reading the orderbook like a professional]] and [[AC 3.16 The trade list - speed, size and rhythm|The trade list: speed, size and rhythm]] teach how to read both.

## Step 5: News, dates and alarms

- **N** shows headlines that concern the loaded market or the whole market, **TOP** only the major ones. A story that several newsrooms report appears once, with their names.
- **ECO** shows upcoming events with a countdown, and `ECO RESULTS` what came out. Hold the mouse over a line to read why it matters.
- **ECON**, **COUN**, **ECST**, **GC**, **WIRP** and **FX** show the economy behind the dates: key rates, inflation, yield curves, expected steps of the Fed and currencies. [[AC 2.11 The world economy on one screen|The world economy on one screen]] explains them.
- **ENRG**, **GLOB** and **SHIP** show oil and gas, the world on a globe, and the ships in the straits ([[AC E3.8 Straits, ships and pictures from space|Straits, ships and pictures from space]]).
- **OMON**, **OVME**, **OVDV** and **GV** are about options and volatility ([[AC 2.12 Options in the terminal|Options in the terminal]]), **RISK** tests your own positions ([[AC 4.11 Stress tests for your positions|Stress tests for your positions]]).
- **GEX**, **GXM**, **GXF**, **GRK**, **FLOW** and **RGM** show what open options make hedging firms do. They have a track of their own, which begins with [[AC E2.1 Gamma, strike by strike|Gamma, strike by strike]].
- **DATA** saves candles, options, yields or ship traffic as a file ([[AC 6.16 Data as files - check it yourself|Data as files: check it yourself]]).
- **ALRT** lists your price alarms. `BTC ALRT 50000` fills in the price, `BTC ALRT +5%` a distance from the price of now; press **Set alarm** to confirm. Alarms sound only while the page is open.

## Step 6: Is it live?

Every live panel says **Live** or **Not live**. If the connection drops, the panel says so and connects again by itself. Do not read prices from a panel that says it is not live.

## Check yourself

**1. A coin leads MOST with +60 %. What does that tell you?**

- A. It will probably keep rising
- B. It rose 60 % in the last 24 hours, and nothing about what comes next
- C. It is a large, safe market

> [!success]- Answer
> **B. It rose 60 % in the last 24 hours, and nothing about what comes next** The ranking describes the past. Check the volume too: big percentage moves are easy in small markets.

**2. Funding averages +0.0050 % and is paid three times a day. Roughly what yearly rate is that?**

- A. 0.005 %
- B. 1.8 %
- C. 5.5 %

> [!success]- Answer
> **C. 5.5 %** 0.005 % × 3 × 365 = 5.475 %. Longs would have paid it on the size of their position.

**3. OI shows that 70 % of accounts are long. What can you conclude?**

- A. 70 % of the money is long
- B. The price must rise
- C. Most accounts are long; the money on both sides is still equal

> [!success]- Answer
> **C. Most accounts are long; the money on both sides is still equal** Every long contract has a short on the other side. The figure counts accounts, whatever their size.

**4. A panel says "Not live". What should you do with its prices?**

- A. Not rely on them until it says Live again
- B. Use them: they are only seconds old
- C. Set an alarm on them

> [!success]- Answer
> **A. Not rely on them until it says Live again** They may be old. The panel connects again by itself and says when it is live.

---

Up: [[Academy Index]] · Previous: [[AC 2.7 The terminal and its command line|The terminal and its command line]] · Next: [[AC 2.9 The whole market at a glance|The whole market at a glance]]
