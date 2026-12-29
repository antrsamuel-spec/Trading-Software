---
tags: [academy, lesson]
lesson: calendar
path: required
minutes: 7
source: frontend/src/academy/lessons/p4-09-calendar.lesson
---

# 4.9 The event calendar

> **In plain words:** Know when big dates are coming, which coins they tend to move, and why the minutes around them are different.

Up: [[Academy Index]] · Previous: [[AC 4.8 Survival - streaks, ruin and your own limits|Survival: streaks, ruin and your own limits]] · Next: [[AC 4.10 News and sudden moves|News and sudden moves]]

| | |
|---|---|
| Path | Phase 4 · Orders, costs and risk · required, in order |
| Kind | A tool of this app |
| Time | about 7 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 4.9 · about the News window tab |
| Demonstrations | 0 on the chart, 2 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 4.1 Orders and how the backtester fills them|Orders and how the backtester fills them]]

> [!abstract]- Words used here
> - **Funding**: A regular payment between buyers and sellers of a perpetual future.
> - **Perpetual**: A futures contract that never ends.
> - **Stop-loss**: An order that closes a losing trade at a set price.
> - **Key rate**: The interest rate that a central bank sets.

## What you will learn

1. Why dates matter
2. Reading the calendar
3. Which coins does it affect?
4. Where the dates come from
5. Check yourself (3 questions)

## Step 1: Why dates matter

Some moments are known in advance: an interest rate decision, an inflation number, a large options expiry. Around them prices can jump within seconds.

Three things change around such a moment:

- **Jumps**: the price can skip over your stop, so you lose more than planned ([[AC 4.3 Stops, targets and R|Stops, targets and R]]).
- **Costs**: the gap between buyers and sellers widens, so market orders get worse prices ([[AC 4.2 Trading costs|Trading costs]]).
- **Orders vanish**: many traders pull their orders just before. The orderbook and the heatmap get thin.

## Step 2: Reading the calendar

> [!example] In the app: News window tab
> The *Show me* button opens the News window tab and outlines the part described here.
>
> The calendar is on the News window. Here is the next big date, counting down every second.

> [!example] In the app: News window tab
> The *Show me* button opens the News window tab and outlines the part described here.
>
> Choose how important an event must be to be listed.

| Kind | What happens |
|---|---|
| Central bank | The central banks of the USA (the Fed), the euro area, Britain and Japan decide on interest rates |
| Inflation, jobs, growth | Official US numbers are published |
| Options and futures expiry | Contracts end |
| New or closing markets | Binance starts or ends trading a coin |
| Funding | Buyers and sellers of perpetual futures pay each other |

The importance label is a rough judgement by this app, not a measurement.

## Step 3: Which coins does it affect?

Events about one coin name that coin. Economic news touches the whole market, so the calendar lists eight large coins with a number such as **1.4×**.

That number is measured: over the last three weeks, the coin moved 1.4 % on average when Bitcoin moved 1 %. A higher number means the coin tends to swing more. It is an estimate from the past and can change.

Under **What came out**, past economic events show their result next to the value before ([[AC 2.11 The world economy on one screen|The world economy on one screen]] explains the numbers). **How did prices react?** shows each coin's change after 5 minutes and after one hour.

> [!warning] Careful
> The calendar says when, not which way. Nobody knows the result beforehand, and even a known result can move prices in either direction.

## Step 4: Where the dates come from

- **Official dates** come from the US Federal Reserve, the Bureau of Labor Statistics, the Bureau of Economic Analysis, the European Central Bank, the Bank of England and the Bank of Japan. They are stored in the app with the day they were checked. After 45 days the app asks you to check the official pages.
- **Live data** comes from Binance and Deribit: prices every second, funding every minute, options every five minutes, markets every hour.
- US releases show the **previous and the actual** figure side by side; before the release only the previous one. There is no forecast: no free source was found whose terms allow showing the expected figure, so look it up yourself if you need it.
- **Results** of inflation and jobs come from the Bureau of Labor Statistics. Key rates come from the Bank for International Settlements, some days after the decision.
- **Not included**: what experts expected, and the results of US growth and spending. Headlines are next to the calendar ([[AC 4.10 News and sudden moves|News and sudden moves]]).

## Check yourself

**1. Why can a stop lose more than planned during a big announcement?**

- A. Stops are switched off
- B. The price can jump past the stop, and it fills at the next available price
- C. Fees double

> [!success]- Answer
> **B. The price can jump past the stop, and it fills at the next available price** A stop becomes a market order. If nobody trades at your price, it fills further away.

**2. ETH shows 1.4×. What does that mean?**

- A. ETH will rise 1.4 % after the event
- B. Over the last three weeks ETH moved about 1.4 % on average when Bitcoin moved 1 %
- C. ETH costs 1.4 times as much as Bitcoin

> [!success]- Answer
> **B. Over the last three weeks ETH moved about 1.4 % on average when Bitcoin moved 1 %** It describes how strongly ETH swung together with Bitcoin in the past. It says nothing about direction.

**3. What does the calendar tell you before an event?**

- A. When it happens and which coins tend to react
- B. Which way prices will go
- C. What experts expect

> [!success]- Answer
> **A. When it happens and which coins tend to react** Direction is never known in advance, and forecasts are not included. The result of inflation and jobs figures appears after the event.

---

Up: [[Academy Index]] · Previous: [[AC 4.8 Survival - streaks, ruin and your own limits|Survival: streaks, ruin and your own limits]] · Next: [[AC 4.10 News and sudden moves|News and sudden moves]]
