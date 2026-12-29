---
tags: [academy, lesson]
lesson: screener
path: required
minutes: 9
source: frontend/src/academy/lessons/p2-13-screener.lesson
---

# 2.13 Finding markets with a screener

> **In plain words:** Ask for every market that fits your conditions, read the answer, and avoid the trap of finding something in pure chance.

Up: [[Academy Index]] · Previous: [[AC 2.12 Options in the terminal|Options in the terminal]] · Next: [[AC 3.1 Bid, ask and the aggressor|Bid, ask and the aggressor]]

| | |
|---|---|
| Path | Phase 2 · Reading this app's chart · required, in order |
| Kind | A tool of this app |
| Time | about 9 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 2.13 · about the Terminal tab |
| Demonstrations | 0 on the chart, 1 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 2.8 The terminal's functions|The terminal's functions]]

## What you will learn

1. A question to the whole market
2. What you can ask
3. Start with volume
4. The trap
5. Check yourself (4 questions)

## Step 1: A question to the whole market

More than 750 perpetuals trade at the same time. Nobody can look at all of them. A **screener** does it for you: you name conditions, and it lists every market that fits **all** of them.

`MOST` ranks by one number ([[AC 2.8 The terminal's functions|The terminal's functions]]). `EQS` combines up to eight.

> [!example] In the app: Terminal tab
> The *Show me* button opens the Terminal tab and outlines the part described here.
>
> Type EQS RSI<30 VOL>10M and press Enter: markets that fell for days and trade at least 10 million dollars a day.

You can also build it with the mouse: **+ Add a condition**, then "at least" or "at most" and a number.

## Step 2: What you can ask

| Word | Meaning |
|---|---|
| **CHG, CHG7D, CHG30D, CHG90D, CHG1Y** | Change in percent over 24 hours, 7, 30, 90 days, one year |
| **VOL** | Dollars traded in 24 hours: 50M is 50 million |
| **RELVOL** | Volume against its own 30-day average; 2 means twice as much as usual |
| **FUND** | Next funding payment in percent |
| **RSI** | 0 to 100, over the last 14 finished days |
| **HIGH, LOW** | Distance from the highest and lowest price of a year |
| **SMA50, SMA200** | Distance from the average of 50 or 200 days |
| **VOLA** | Yearly volatility in percent |
| **CORR, BETA** | How closely, and how far, it moves with Bitcoin |
| **RANGE, PRICE** | Place in the range of the day (0 to 100), and the price |

Add `SECTOR=AI`, `SECTOR=STOCKS` or `SECTOR=CHIPS` for one part of the market, and `SORT=-RELVOL` to see the largest first.

> `HIGH>-5` means at most 5 % below the year's high. A coin at 96 with a high of 100 stands at −4 %, so it fits. A coin at 90 stands at −10 % and does not.

Prices, volume and funding are live, so markets enter and leave the list while you watch. The other numbers need a year of daily candles. They load one market after the other; the line above the table says how many are still missing.

## Step 3: Start with volume

Put a condition on volume into every screen. In a tiny market the numbers look wild, and you would pay a large part of any gain for getting in and out ([[AC 2.9 The whole market at a glance|The whole market at a glance]]).

Then add the one thing you are really interested in. With each further condition the list gets shorter, and the reasons for it get weaker.

> [!tip] Tip
> **Save this screen** keeps the question and gives a new answer every day. **Make a watchlist** keeps the answer of today, so that you can check next week what became of these markets.

## Step 4: The trap

With 500 markets, something unusual happens somewhere every day, by chance alone.

> An event with a chance of 1 in 100 per market and day shows up about 500 × 0.01 = **5 times a day**. Five coins in your list prove nothing.

It gets worse if you try many conditions and keep the one that "would have worked". You have then searched until chance gave you something nice.

- A screen tells you **where to look**, not what to do.
- Coins that vanished from the exchange are not in the list. The past of those that are left looks better than it was (*survivorship bias*).
- To learn whether a condition predicts anything, test it: the Research window counts how often you tried ([[AC 6.10 Optimizing without fooling yourself|Optimizing without fooling yourself]]).

## Check yourself

**1. What does EQS CHG7D>10 VOL>50M show?**

- A. Markets that rose or were traded a lot
- B. Markets that rose at least 10 % in 7 days and traded at least 50 million dollars in 24 hours
- C. The 10 largest markets

> [!success]- Answer
> **B. Markets that rose at least 10 % in 7 days and traded at least 50 million dollars in 24 hours** Every condition must fit, not just one.

**2. A coin is 12 % below its year's high. Does it fit HIGH>-10?**

- A. Yes
- B. No, −12 is below −10
- C. Only if the volume is high

> [!success]- Answer
> **B. No, −12 is below −10** "At least −10" allows 0 to 10 % below the high.

**3. You try 40 combinations until one lists only coins that rose later. What have you found?**

- A. A signal
- B. Probably chance: with enough tries, something always fits
- C. A mistake in the screener

> [!success]- Answer
> **B. Probably chance: with enough tries, something always fits** Only a test on data you have not looked at can tell.

**4. Why does the list leave out a coin that was listed three weeks ago when you ask for RSI?**

- A. There are not enough finished days to calculate it
- B. New coins are dangerous
- C. It has no volume

> [!success]- Answer
> **A. There are not enough finished days to calculate it** A missing number never fits. "Unknown" is not "small".

---

Up: [[Academy Index]] · Previous: [[AC 2.12 Options in the terminal|Options in the terminal]] · Next: [[AC 3.1 Bid, ask and the aggressor|Bid, ask and the aggressor]]
